import base64
import binascii
import re
import unicodedata

from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from hallel.repertorio.cifra import chordpro_para_texto, texto_para_chordpro
from hallel.repertorio.esquemas import (
    ArquivoEntrada,
    FalhaSaida,
    ImportacaoSaida,
    MusicaEntrada,
    MusicaResumo,
    MusicaSaida,
)
from hallel.repertorio.importacao import ArquivoLido, ler_arquivo
from hallel.repertorio.modelos import Musica

MAX_BYTES_ARQUIVO = 2 * 1024 * 1024
MAX_TITULO = 200
MAX_ARTISTA = 120
MAX_CIFRA = 50_000

MSG_ILEGIVEL = "Não consegui ler este arquivo. Ele é um .docx?"
MSG_TITULO_REPETIDO = "Já existe uma música com esse título"
MSG_TITULO_INVALIDO = "Escreva o título (até 200 letras)."
MSG_ARTISTA_GRANDE = "O artista pode ter até 120 letras."
MSG_CIFRA_GRANDE = "A cifra passa de 50.000 letras."


class MusicaNaoEncontrada(Exception):
    pass


class TituloRepetido(Exception):
    pass


def normalizar_titulo(titulo: str) -> str:
    sem_acento = "".join(
        c for c in unicodedata.normalize("NFKD", titulo) if not unicodedata.combining(c)
    )
    return re.sub(r"\s+", " ", sem_acento.casefold()).strip()


def saida(musica: Musica) -> MusicaSaida:
    return MusicaSaida(
        id=musica.id,
        titulo=musica.titulo,
        artista=musica.artista,
        tom_original=musica.tom_original,
        cifra=chordpro_para_texto(musica.cifra_chordpro),
    )


def listar(db: Session, ministerio_id: int) -> list[Musica]:
    return list(
        db.scalars(
            select(Musica)
            .where(Musica.ministerio_id == ministerio_id)
            .order_by(Musica.titulo_normalizado, Musica.id)
        )
    )


def obter(db: Session, musica_id: int) -> Musica:
    musica = db.get(Musica, musica_id)
    if musica is None:
        raise MusicaNaoEncontrada
    return musica


def _titulo_em_uso(
    db: Session, ministerio_id: int, normalizado: str, ignorar_id: int | None = None
) -> bool:
    consulta = select(Musica.id).where(
        Musica.ministerio_id == ministerio_id, Musica.titulo_normalizado == normalizado
    )
    if ignorar_id is not None:
        consulta = consulta.where(Musica.id != ignorar_id)
    return db.scalar(consulta) is not None


def _gravar(db: Session) -> None:
    try:
        db.commit()
    except IntegrityError:  # duas gravações do mesmo título ao mesmo tempo
        db.rollback()
        raise TituloRepetido from None


def criar(db: Session, ministerio_id: int, dados: MusicaEntrada) -> Musica:
    normalizado = normalizar_titulo(dados.titulo)
    if _titulo_em_uso(db, ministerio_id, normalizado):
        raise TituloRepetido
    musica = Musica(
        ministerio_id=ministerio_id,
        titulo=dados.titulo,
        titulo_normalizado=normalizado,
        artista=dados.artista,
        tom_original=dados.tom,
        cifra_chordpro=texto_para_chordpro(dados.cifra),
    )
    db.add(musica)
    _gravar(db)
    return musica


def atualizar(db: Session, musica: Musica, dados: MusicaEntrada) -> Musica:
    normalizado = normalizar_titulo(dados.titulo)
    if _titulo_em_uso(db, musica.ministerio_id, normalizado, musica.id):
        raise TituloRepetido
    musica.titulo = dados.titulo
    musica.titulo_normalizado = normalizado
    musica.artista = dados.artista
    musica.tom_original = dados.tom
    musica.cifra_chordpro = texto_para_chordpro(dados.cifra)
    _gravar(db)
    return musica


def excluir(db: Session, musica: Musica) -> None:
    db.delete(musica)
    db.commit()


def _ler(arquivo: ArquivoEntrada) -> ArquivoLido:
    try:
        conteudo = base64.b64decode(arquivo.conteudo_base64, validate=True)
    except (binascii.Error, ValueError):
        conteudo = b""
    if not conteudo or len(conteudo) > MAX_BYTES_ARQUIVO:
        return ler_arquivo(arquivo.nome, b"")  # título do nome; o motivo é o de "ilegível"
    return ler_arquivo(arquivo.nome, conteudo)


def _lista_de_tons(tons: list[str]) -> str:
    unicos = list(dict.fromkeys(tons))
    if len(unicos) == 1:
        return unicos[0]
    return f"{', '.join(unicos[:-1])} e {unicos[-1]}"


def _falha(lido: ArquivoLido, motivo: str) -> FalhaSaida:
    return FalhaSaida(
        nome=lido.nome,
        motivo=motivo,
        titulo=lido.titulo,
        artista=lido.artista,
        tom=lido.tom,
        cifra=lido.cifra,
    )


def importar(db: Session, ministerio_id: int, arquivos: list[ArquivoEntrada]) -> ImportacaoSaida:
    lidos = [_ler(a) for a in arquivos]
    motivos: list[str | None] = [lido.motivo for lido in lidos]

    for i, lido in enumerate(lidos):
        if motivos[i] is not None:
            continue
        if not lido.titulo or len(lido.titulo) > MAX_TITULO:
            motivos[i] = MSG_TITULO_INVALIDO
        elif lido.artista is not None and len(lido.artista) > MAX_ARTISTA:
            motivos[i] = MSG_ARTISTA_GRANDE
        elif lido.cifra is not None and len(lido.cifra) > MAX_CIFRA:
            motivos[i] = MSG_CIFRA_GRANDE

    # cópias com o mesmo título e o mesmo tom: fica a primeira, as outras são ignoradas
    ignoradas: list[int] = []
    vistos: set[tuple[str, str | None]] = set()
    grupos: dict[str, list[int]] = {}
    for i, lido in enumerate(lidos):
        if motivos[i] is not None:
            continue
        chave = (normalizar_titulo(lido.titulo), lido.tom)
        if chave in vistos:
            ignoradas.append(i)
            continue
        vistos.add(chave)
        grupos.setdefault(chave[0], []).append(i)
    for indices in grupos.values():
        if len(indices) > 1:
            lista = _lista_de_tons([lidos[i].tom or "" for i in indices])
            for i in indices:
                motivos[i] = f"Veio em mais de um tom ({lista}). Envie só o do tom original."

    resultado = ImportacaoSaida(salvas=[], falhas=[], ignoradas=[lidos[i].nome for i in ignoradas])
    for i, (lido, motivo) in enumerate(zip(lidos, motivos, strict=True)):
        if i in ignoradas:
            continue
        if motivo is None:
            assert lido.tom is not None and lido.cifra is not None
            dados = MusicaEntrada(
                titulo=lido.titulo, artista=lido.artista, tom=lido.tom, cifra=lido.cifra
            )
            try:
                musica = criar(db, ministerio_id, dados)
            except TituloRepetido:
                motivo = MSG_TITULO_REPETIDO
            else:
                resultado.salvas.append(MusicaResumo.model_validate(musica))
                continue
        resultado.falhas.append(_falha(lido, motivo))
    return resultado
