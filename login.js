
import { auth } from './firebase.js';
import { signInWithEmailAndPassword } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";

const btn = document.getElementById('btnLogin');
btn?.addEventListener('click', login);
window.addEventListener('keydown', (e)=>{ if(e.key==='Enter') login() });

async function login(){
  const m = document.getElementById('loginMatricula').value.trim();
  const s = document.getElementById('loginSenha').value;
  if(!m){ alert('Informe a matrícula'); return; }
  const email = `${m}@movebuss.local`;
  try{
    await signInWithEmailAndPassword(auth, email, s);
    localStorage.setItem('matricula', m);
    location.href = 'painel.html';
  }catch(err){
    console.error(err);
    const msg = (err && err.code) ? err.code.replace('auth/','').replaceAll('-',' ').toUpperCase() : err.message;
    alert('Falha no login: ' + msg);
  }
}
