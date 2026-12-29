import smtplib
import ssl
from email.message import EmailMessage
from typing import Protocol

from hallel.config import Settings, get_settings


class Mailer(Protocol):
    def enviar(self, para: str, assunto: str, texto: str) -> None: ...


class SmtpMailer:
    def __init__(self, settings: Settings) -> None:
        self._settings = settings

    def enviar(self, para: str, assunto: str, texto: str) -> None:
        s = self._settings
        mensagem = EmailMessage()
        mensagem["From"] = s.email_remetente
        mensagem["To"] = para
        mensagem["Subject"] = assunto
        mensagem.set_content(texto)
        with smtplib.SMTP(s.smtp_host, s.smtp_porta, timeout=15) as smtp:
            smtp.starttls(context=ssl.create_default_context())
            smtp.login(s.smtp_usuario, s.smtp_senha)
            smtp.send_message(mensagem)


class MailerMemoria:
    def __init__(self) -> None:
        self.enviados: list[tuple[str, str, str]] = []

    def enviar(self, para: str, assunto: str, texto: str) -> None:
        self.enviados.append((para, assunto, texto))


def get_mailer() -> Mailer:
    return SmtpMailer(get_settings())
