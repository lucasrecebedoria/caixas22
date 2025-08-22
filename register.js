
import { auth, db, doc, setDoc } from './firebase.js';
import { createUserWithEmailAndPassword } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";

document.getElementById('btnRegister')?.addEventListener('click', register);
window.addEventListener('keydown', (e)=>{ if(e.key==='Enter') register(); });

async function register(){
  const m = document.getElementById('regMatricula').value.trim();
  const n = document.getElementById('regNome').value.trim();
  const s = document.getElementById('regSenha').value;
  if(!m || !n || !s){ alert('Preencha todos os campos'); return; }
  const email = `${m}@movebuss.local`;
  try{
    const cred = await createUserWithEmailAndPassword(auth, email, s);
    await setDoc(doc(db, 'users', cred.user.uid), {
      matricula: m, nome: n, email, isAdmin: ['4144','70029','6266'].includes(m), createdAt: new Date().toISOString()
    });
    alert('Conta criada! Faça login.');
    location.href='index.html';
  }catch(err){
    alert('Erro no cadastro: '+(err.code||err.message));
  }
}
