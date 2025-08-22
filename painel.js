
import { auth, db, doc, setDoc, getDoc, updateDoc, addDoc, collection, serverTimestamp, onSnapshot, query, orderBy } from './firebase.js';
import { signOut, updatePassword, EmailAuthProvider, reauthenticateWithCredential } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";

const ADMINS = ['4144','70029','6266'];
const matricula = localStorage.getItem('matricula');
if(!matricula){ location.href='index.html'; }

const isAdmin = ADMINS.includes(matricula);
const topUser = document.getElementById('topUser');
topUser.textContent = `Usuário ${matricula}`;
topUser.classList.add('badge-pill');
if(isAdmin){ topUser.classList.add('badge-gold'); }

document.getElementById('matRecebedor').value = matricula;
document.getElementById('data').valueAsDate = new Date();
document.getElementById('qtd').addEventListener('input', calcValor);
function calcValor(){
  const q = Number(document.getElementById('qtd').value || 0);
  document.getElementById('valor').value = (q*5).toFixed(2);
}
calcValor();

// Caixa doc id por dia/usuario
function todayId(){
  const d = new Date(); const y=d.getFullYear(); const m=String(d.getMonth()+1).padStart(2,'0'); const day=String(d.getDate()).padStart(2,'0');
  return `${matricula}-${y}${m}${day}`;
}

const caixaRef = doc(db, 'caixas', todayId());

async function carregarStatus(){
  const snap = await getDoc(caixaRef);
  if(!snap.exists()){
    setBloqueado(true, 'Caixa fechado');
    document.getElementById('statusText').textContent = 'Caixa Fechado';
    return;
  }
  const c = snap.data();
  const aberto = c.status === 'aberto';
  setBloqueado(!aberto, aberto ? 'Caixa Aberto' : 'Caixa Fechado');
  document.getElementById('statusText').textContent = aberto ? 'Caixa Aberto' : 'Caixa Fechado';
}
carregarStatus();

function setBloqueado(b, msg){
  document.getElementById('bloqueado').classList.toggle('hidden', !b);
  document.getElementById('formLanc').classList.toggle('hidden', b);
  if(msg) document.getElementById('statusText').textContent = msg;
}

document.getElementById('btnAbrir').onclick = async ()=>{
  await setDoc(caixaRef, { status:'aberto', matricula, abertura: new Date().toISOString(), total:0 }, { merge:true });
  await carregarStatus();
};

document.getElementById('btnFechar').onclick = async ()=>{
  await updateDoc(caixaRef, { status:'fechado', fechamento: new Date().toISOString() });
  await carregarStatus();
  await gerarRelatorioA4(); // baixa o PDF A4 ao fechar
};

document.getElementById('btnLogout').onclick = async ()=>{
  await signOut(auth);
  localStorage.clear();
  location.href='index.html';
};

document.getElementById('btnAlterarSenha').onclick = async ()=>{
  const nova = prompt('Nova senha:');
  if(!nova) return;
  try{
    // Se a sessão exigir reautenticação, solicite senha atual
    await updatePassword(auth.currentUser, nova);
    alert('Senha alterada!');
  }catch(e){
    alert('Falha ao alterar. Talvez precise relogar.');
  }
};

// Salvar lançamento + recibo térmico
document.getElementById('btnSalvar').onclick = async ()=>{
  const abertoSnap = await getDoc(caixaRef);
  if(!abertoSnap.exists() || abertoSnap.data().status!=='aberto'){
    alert('Abra o caixa antes de lançar.');
    return;
  }
  const validador = document.getElementById('validador').value;
  const qtd = Number(document.getElementById('qtd').value||0);
  const valor = qtd*5;
  const prefixo3 = document.getElementById('prefixo').value.padStart(3,'0');
  const prefixo = `55${prefixo3}`;
  const data = document.getElementById('data').value;
  const matMot = document.getElementById('matMotorista').value;
  const matRec = matricula;

  const lancRef = await addDoc(collection(caixaRef, 'lancamentos'), {
    validador, qtd, valor, prefixo, data, matMotorista: matMot, matRecebedor: matRec,
    createdAt: serverTimestamp()
  });

  await updateDoc(caixaRef, { total: (abertoSnap.data().total||0) + valor });

  // Gera e baixa o PDF do recibo (térmica 80x150)
  await window.gerarReciboTermico({
    validador, qtd, valor, prefixo, matMotorista: matMot, matRecebedor: matRec
  });
};

// Solicitar sangria (admin aprova separadamente)
document.getElementById('btnSolicitarSangria').onclick = async ()=>{
  const abertoSnap = await getDoc(caixaRef);
  if(!abertoSnap.exists() || abertoSnap.data().status!=='aberto'){ alert('Abra o caixa primeiro.'); return; }
  const valor = Number(document.getElementById('sangriaValor').value||0);
  const motivo = document.getElementById('sangriaMotivo').value||'';
  if(!valor){ alert('Informe um valor.'); return; }
  await addDoc(collection(caixaRef, 'sangrias'), {
    valor, motivo, aprovada:false, solicitante: matricula, createdAt: serverTimestamp()
  });
  alert('Sangria solicitada. Um admin precisa aprovar.');
};

// Tabela de lançamentos ao vivo
const qLanc = query(collection(caixaRef,'lancamentos'), orderBy('createdAt','asc'));
onSnapshot(qLanc, (snap)=>{
  const tbody = document.getElementById('tbody');
  tbody.innerHTML = '';
  let total = 0;
  snap.forEach(docSnap=>{
    const d = docSnap.data();
    total += (d.valor||0);
    const tr = document.createElement('tr');
    const hora = d.createdAt?.toDate ? d.createdAt.toDate().toLocaleString('pt-BR') : '';
    tr.innerHTML = `<td>${hora}</td><td>${d.validador}</td><td>${d.prefixo}</td><td>${d.qtd}</td><td>R$ ${Number(d.valor).toFixed(2)}</td><td>${d.matMotorista||''}</td>`;
    tbody.appendChild(tr);
  });
});

// Relatório A4 ao fechar
async function gerarRelatorioA4(){
  const { jsPDF } = await import('https://cdn.jsdelivr.net/npm/jspdf@2.5.1/dist/jspdf.es.min.js');
  const lancSnap = await (await import('https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js')).getDocs(
    (await import('https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js')).collection(db, 'caixas', `${todayId()}`,'lancamentos')
  );
  const docpdf = new jsPDF({ unit:'mm', format:'a4' });
  docpdf.setFont('helvetica','bold'); docpdf.setFontSize(16);
  docpdf.text('Relatório de Caixa - MOVE BUSS', 14, 18);
  docpdf.setFontSize(11); docpdf.setFont('helvetica','normal');
  docpdf.text(`Matrícula: ${matricula}`, 14, 26);
  const y0 = 36; let y = y0;
  docpdf.setFont('helvetica','bold'); docpdf.text('Hora          Validador  Prefixo   Qtd   Valor    Motorista', 14, y); y+=6;
  docpdf.setFont('helvetica','normal');
  let total = 0;
  lancSnap.forEach(s=>{
    const d = s.data();
    total += d.valor||0;
    const hora = d.createdAt?.toDate ? d.createdAt.toDate().toLocaleString('pt-BR') : '';
    docpdf.text(`${hora}`,14,y);
    docpdf.text(`${d.validador}`,64,y);
    docpdf.text(`${d.prefixo}`,92,y);
    docpdf.text(String(d.qtd),116,y);
    docpdf.text(`R$ ${Number(d.valor).toFixed(2)}`,132,y);
    docpdf.text(`${d.matMotorista||''}`,166,y);
    y+=6; if(y>280){ docpdf.addPage(); y=20; }
  });
  y+=6; docpdf.setFont('helvetica','bold'); docpdf.text(`Total abastecimentos: R$ ${total.toFixed(2)}`, 14, y);
  const file = `relatorio_${matricula}_${new Date().toISOString().slice(0,10)}.pdf`;
  docpdf.save(file);
}
window.gerarRelatorioA4 = gerarRelatorioA4;

function todayId(){
  const d = new Date(); const y=d.getFullYear(); const m=String(d.getMonth()+1).padStart(2,'0'); const day=String(d.getDate()).padStart(2,'0');
  return `${matricula}-${y}${m}${day}`;
}
