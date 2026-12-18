import {createHash} from 'node:crypto';
import { json } from '../pms/http';
import { AccessError,staffSession } from '../pms/auth';
import type { RouteHandler } from './types';
import * as rooms from './routes/pms/rooms';
import * as quote from './routes/pms/quote';
import * as checkout from './routes/pms/checkout';
import * as status from './routes/pms/status';
import * as webhook from './routes/pms/stripe-webhook';
import * as operations from './routes/admin/operations';
import * as configuration from './routes/admin/configuration';
import * as history from './routes/admin/history';
import * as sessions from './routes/admin/sessions';
import * as auth from './routes/auth/[...all]';
import * as contact from './routes/contact';
import { paymentServiceConfigured } from '../pms/payment-worker';

type Routes = { GET?:RouteHandler;POST?:RouteHandler;ALL?:RouteHandler };
const routes:Record<string,Routes>={
 '/api/pms/rooms':rooms,'/api/pms/quote':quote,'/api/pms/checkout':checkout,
 '/api/pms/status':status,'/api/pms/stripe-webhook':webhook,
 '/api/admin/operations':operations,'/api/admin/configuration':configuration,
 '/api/admin/history':history,'/api/admin/sessions':sessions,'/api/contact':contact,
};
// Reservas e pagamentos pelo site estão fechados até o cliente os querer (BOOKINGS_ENABLED=false em produção).
// Enquanto estiverem, as rotas públicas da reserva respondem como se não existissem: nada de quartos, preços
// ou dados de teste à vista. As páginas de resultado e o estado ficam abertos também quando há pagamentos
// configurados, porque as ligações de cobrança de saldo enviadas pelo painel voltam para elas.
export const bookingsOpen=()=>process.env.BOOKINGS_ENABLED==='true';
export const paymentPagesOpen=()=>bookingsOpen()||paymentServiceConfigured();
const bookingRoutes=new Set(['/api/pms/rooms','/api/pms/quote','/api/pms/checkout']);
export const publicPages=new Set(['/','/casa','/mapa','/reservas','/tradicoes','/sobre-nos','/termos','/privacidade']);
// Old public addresses keep working after the site restructure.
export const legacyRedirects:Record<string,string>={'/onde-estamos':'/mapa','/contactos':'/sobre-nos#contactos','/casas':'/reservas','/casas/nascente':'/reservas','/casas/poente':'/reservas','/index.html':'/'};
export const adminPages=new Set(['','login','security','history','sessions','calendar','reservations','finance','recover','reset-password']);
export const protectedPath=(path:string)=>path==='/admin'||path.startsWith('/admin/')||path.startsWith('/api/admin/')||path.startsWith('/api/auth/');
export function securityHeaders(path:string){
 // HSTS: browsers that saw the site once only use HTTPS for a year (ignored on plain-HTTP localhost).
 const h=new Headers({'X-Content-Type-Options':'nosniff','Strict-Transport-Security':'max-age=31536000','Referrer-Policy':'strict-origin-when-cross-origin',
  'Permissions-Policy':'camera=(), microphone=(), geolocation=(), payment=(), usb=(), interest-cohort=()'});
 if(protectedPath(path)){
  h.set('Cache-Control','no-store');h.set('X-Robots-Tag','noindex, nofollow');h.set('Referrer-Policy','no-referrer');
  h.set('Content-Security-Policy',"frame-ancestors 'none'; object-src 'none'; base-uri 'self'");
 }
 return h;
}
export async function handleApi(request:Request,clientAddress:string):Promise<Response>{
 const url=new URL(request.url),path=url.pathname.replace(/\/$/,'');
 const route=path.startsWith('/api/auth/')?auth:routes[path];
 if(!route||(bookingRoutes.has(path)&&!bookingsOpen())||(path==='/api/pms/status'&&!paymentPagesOpen()))return json(404,{error:'Página não encontrada.'});
 const method=request.method==='HEAD'?'GET':request.method;
 const handler=route.ALL??route[method as 'GET'|'POST'];
 if(!handler){const response=json(405,{error:'Método inválido.'});response.headers.set('Allow',Object.keys(route).filter(k=>['GET','POST'].includes(k)).join(', '));return response;}
 const response=await handler({request,url,clientAddress});
 for(const [key,value] of securityHeaders(path))response.headers.set(key,value);
 return response;
}
export async function adminBootstrap(request:Request):Promise<Response|{page:string;userName:string;factorEnabled:boolean}>{
 const page=new URL(request.url).pathname.replace(/\/$/,'').slice('/admin'.length).replace(/^\//,'');
 if(!adminPages.has(page))return new Response('Página não encontrada',{status:404});
 let userName='',factorEnabled=false;
 if(!['login','recover','reset-password'].includes(page)){
  try{const actor=await staffSession(request,page!=='security');userName=actor.user.name;factorEnabled=actor.user.twoFactorEnabled===true;}
  catch(error){
   if(error instanceof AccessError){if(error.status===401)return new Response(null,{status:302,headers:{Location:'/admin/login'}});if(error.message.startsWith('Configure'))return new Response(null,{status:302,headers:{Location:'/admin/security'}});return new Response('Acesso não autorizado.',{status:403});}
   return new Response('Configure o acesso administrativo para continuar.',{status:503});
  }
 }
 return {page,userName,factorEnabled};
}
// Content-Security-Policy for the HTML pages. Inline scripts are allowed only by the hash of their exact text,
// so each page lists the scripts it really carries (the opening animation is left out of inner pages).
// Styles keep 'unsafe-inline': the opening's <style> block and GSAP's inline style attributes need it.
// Site and admin serve their own fonts (src/fontes), so no third-party font origin is allowed.
const inlineScripts=/<script(?![^>]*\bsrc=)(?![^>]*type="application\/(?:ld\+)?json")[^>]*>([\s\S]*?)<\/script>/g;
const sha256=(text:string)=>`'sha256-${createHash('sha256').update(text,'utf8').digest('base64')}'`;
export function pageCsp(html:string){
 const hashes=[...html.matchAll(inlineScripts)].map(m=>sha256(m[1]));
 return ["default-src 'self'",`script-src 'self'${hashes.length?' '+hashes.join(' '):''}`,
  "style-src 'self' 'unsafe-inline'","font-src 'self'",
  "img-src 'self' data: blob:","connect-src 'self'","frame-ancestors 'none'","object-src 'none'","base-uri 'self'","form-action 'self'"].join('; ');
}
export const bootstrapJson=(value:unknown)=>JSON.stringify(value).replace(/</g,'\\u003c').replace(/\u2028/g,'\\u2028').replace(/\u2029/g,'\\u2029');
