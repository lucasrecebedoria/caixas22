
import { auth, db, doc, getDoc, setDoc, updateDoc, serverTimestamp } from './firebase.js';
import { onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";

const recebedorMatriculaEl = document.getElementById('recebedorMatricula');
const statusCaixaEl = document.getElementById('statusCaixa');
const btnAbrir = document.getElementById('btnAbrir');
const btnFechar = document.getElementById('btnFechar');

function getTodayId(){
  const d = new Date();
  return d.toISOString().split('T')[0]; // yyyy-mm-dd
}

function atualizarInterfaceCaixa(status){
  if(status === 'aberto'){
    statusCaixaEl.textContent = '✅ Caixa Aberto';
    btnAbrir.style.display = 'none';
    btnFechar.style.display = 'inline-block';
  }else{
    statusCaixaEl.textContent = '❌ Caixa Fechado';
    btnAbrir.style.display = 'inline-block';
    btnFechar.style.display = 'none';
  }
}

async function abrirCaixa(){
  const user = auth.currentUser;
  if(!user){ alert('Faça login.'); return; }
  const matricula = user.email.split('@')[0];
  const ref = doc(db, 'caixas', `${matricula}_${getTodayId()}`);
  await setDoc(ref, { matricula, status:'aberto', abertoEm: serverTimestamp(), fechadoEm: null }, { merge:true });
  atualizarInterfaceCaixa('aberto');
}

async function fecharCaixa(){
  const user = auth.currentUser;
  if(!user){ alert('Faça login.'); return; }
  const matricula = user.email.split('@')[0];
  const ref = doc(db, 'caixas', `${matricula}_${getTodayId()}`);
  await updateDoc(ref, { status:'fechado', fechadoEm: serverTimestamp() });
  atualizarInterfaceCaixa('fechado');
}

onAuthStateChanged(auth, async (user)=>{
  if(!user){ location.href='index.html'; return; }
  const matricula = user.email.split('@')[0];
  recebedorMatriculaEl.textContent = matricula;
  const ref = doc(db, 'caixas', `${matricula}_${getTodayId()}`);
  const snap = await getDoc(ref);
  if(snap.exists()) atualizarInterfaceCaixa(snap.data().status);
  else atualizarInterfaceCaixa('fechado');
});

window.abrirCaixa = abrirCaixa;
window.fecharCaixa = fecharCaixa;
window.logout = ()=> signOut(auth).then(()=>{ localStorage.clear(); location.href='index.html'; });
