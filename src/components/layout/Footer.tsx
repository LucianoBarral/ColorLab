import { ROUTES } from '../../router';

export function Footer() {
  return (
    <footer className="footer">
      <div className="container">
        <p>
          ColorLab — ferramenta educativa sobre transformações lineares. As simulações são aproximações
          computacionais e o Desafio das Cores não é um teste clínico.
        </p>
        <p>
          Suas imagens são processadas no seu próprio dispositivo e nunca são enviadas a servidores.{' '}
          <a href={ROUTES.about}>Referências e limitações</a>
        </p>
      </div>
    </footer>
  );
}
