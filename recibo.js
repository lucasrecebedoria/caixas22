
// Geração do PDF térmico 80mm x 150mm, alinhado à direita, labels em negrito
window.gerarReciboTermico = async function(data){
  const { jsPDF } = await import('https://cdn.jsdelivr.net/npm/jspdf@2.5.1/dist/jspdf.es.min.js');
  const pdf = new jsPDF({ unit:'mm', format:[80,150] });

  // Logo
  try{
    const imgData = await toDataURL('MOVE_BUSS_LOGO02.png');
    pdf.addImage(imgData, 'PNG', 15, 6, 50, 16); // centralizado
  }catch(e){}

  let y = 28;
  pdf.setFont('helvetica','bold'); pdf.setFontSize(14);
  pdf.text('RECIBO DE PAGAMENTO MANUAL', 40, y, { align:'center' }); y+=8;
  pdf.setFontSize(12);

  const linha = (label, value)=>{
    pdf.setFont('helvetica','bold'); pdf.text(label, 6, y);
    pdf.setFont('helvetica','normal'); pdf.text(String(value||''), 74, y, { align:'right' });
    y+=6;
  };

  linha('Tipo de validador:', data.validador);
  linha('PREFIXO: 55', String(data.prefixo));
  linha('QUANTIDADE BORDOS:', data.qtd);
  linha('VALOR: R$', `R$ ${Number(data.valor).toFixed(2)}`);
  linha('MATRÍCULA MOTORISTA:', data.matMotorista);
  linha('MATRÍCULA RECEBEDOR:', data.matRecebedor);
  const agora = new Date().toLocaleString('pt-BR');
  linha('DATA RECEBIMENTO:', agora);

  y+=4;
  pdf.text('ASSINATURA RECEBEDOR:', 6, y); y+=14;
  pdf.text('_____________________________', 6, y);

  pdf.save(`recibo_${data.matRecebedor}_${new Date().toISOString().slice(0,10)}.pdf`);
};

async function toDataURL(url){
  const res = await fetch(url);
  const blob = await res.blob();
  return await new Promise((resolve)=>{
    const reader = new FileReader();
    reader.onload = ()=> resolve(reader.result);
    reader.readAsDataURL(blob);
  });
}
