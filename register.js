
import { auth, db, doc, setDoc } from './firebase.js';
import { createUserWithEmailAndPassword } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";

const btn = document.getElementById('btnRegister');
btn?.addEventListener('click', register);
window.addEventListener('keydown', (e)=>{ if(e.key==='Enter') register() });

async function register(){
  const m = document.getElementById('regMatricula').value.trim();
  const n = document.getElementById('regNome').value.trim();
  const s = document.getElementById('regSenha').value;
  if(!m || !n || !s){ alert('Preencha todos os campos'); return; }
  const email = `${m}@movebuss.local`;
  try{
    const cred = await createUserWithEmailAndPassword(auth, email, s);
    const uid = cred.user.uid;
    // salva perfil em /users/{uid}
    await setDoc(doc(db, 'users', uid), {
      matricula: m,
      nome: n,
      email,
      isAdmin: ['4144','70029','6266'].includes(m),
      createdAt: new Date().toISOString()
    });
    alert('Conta criada com sucesso! Faça login.');
    location.href = 'index.html';
  }catch(err){
    console.error(err);
    const msg = (err && err.code) ? err.code.replace('auth/','').replaceAll('-',' ').toUpperCase() : err.message;
    alert('Erro no cadastro: ' + msg);
  }
}
