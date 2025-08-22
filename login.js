
import { auth } from './firebase.js';
import { signInWithEmailAndPassword, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";

onAuthStateChanged(auth, (user)=>{
  if(user){ localStorage.setItem('matricula', user.email.split('@')[0]); location.href='painel.html'; }
});

document.getElementById('btnLogin')?.addEventListener('click', login);
window.addEventListener('keydown', (e)=>{ if(e.key==='Enter') login(); });

async function login(){
  const m = document.getElementById('loginMatricula').value.trim();
  const s = document.getElementById('loginSenha').value;
  if(!m){ alert('Informe a matrícula'); return; }
  try{
    await signInWithEmailAndPassword(auth, `${m}@movebuss.local`, s);
    localStorage.setItem('matricula', m);
    location.href='painel.html';
  }catch(err){
    alert('Falha no login: ' + (err.code||err.message));
  }
}
