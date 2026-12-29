import smtplib
import ssl
from typing import ClassVar

from hallel.config import Settings
from hallel.email.mailer import MailerMemoria, SmtpMailer


class SmtpFalso:
    instancias: ClassVar[list["SmtpFalso"]] = []

    def __init__(self, host, porta, timeout=None):
        self.host, self.porta, self.timeout = host, porta, timeout
        self.chamadas: list[str] = []
        self.mensagem = None
        SmtpFalso.instancias.append(self)

    def __enter__(self):
        return self

    def __exit__(self, *args):
        return False

    def starttls(self, context=None):
        self.chamadas.append("starttls")
        self.contexto = context

    def login(self, usuario, senha):
        self.chamadas.append("login")
        self.credenciais = (usuario, senha)

    def send_message(self, mensagem):
        self.chamadas.append("send_message")
        self.mensagem = mensagem


def test_smtp_mailer_monta_mensagem(monkeypatch):
    SmtpFalso.instancias = []
    monkeypatch.setattr(smtplib, "SMTP", SmtpFalso)
    settings = Settings(
        database_url="postgresql://x/y",
        smtp_host="smtp.exemplo.com",
        smtp_porta=587,
        smtp_usuario="usuario",
        smtp_senha="segredo",
        email_remetente="hallel@exemplo.com",
    )
    SmtpMailer(settings).enviar("ana@x.com", "Assunto", "Corpo do texto")
    (smtp,) = SmtpFalso.instancias
    assert (smtp.host, smtp.porta) == ("smtp.exemplo.com", 587)
    assert smtp.timeout == 15  # um servidor SMTP travado não pode prender a thread para sempre
    assert smtp.chamadas == ["starttls", "login", "send_message"]
    assert smtp.contexto is not None
    assert smtp.contexto.verify_mode == ssl.CERT_REQUIRED
    assert smtp.contexto.check_hostname is True
    assert smtp.credenciais == ("usuario", "segredo")
    assert smtp.mensagem["From"] == "hallel@exemplo.com"
    assert smtp.mensagem["To"] == "ana@x.com"
    assert smtp.mensagem["Subject"] == "Assunto"
    assert "Corpo do texto" in smtp.mensagem.get_content()


def test_mailer_memoria_guarda_envios():
    m = MailerMemoria()
    m.enviar("a@x.com", "s", "t")
    assert m.enviados == [("a@x.com", "s", "t")]
