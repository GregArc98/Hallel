// Ícones Material Symbols (arredondados, peso 400), do pacote @material-symbols/svg-400 (Apache-2.0).
// Só os importados aqui entram no build.
import cake from "@material-symbols/svg-400/rounded/cake.svg?raw";
import hourglassTop from "@material-symbols/svg-400/rounded/hourglass_top.svg?raw";
import lock from "@material-symbols/svg-400/rounded/lock.svg?raw";
import lockReset from "@material-symbols/svg-400/rounded/lock_reset.svg?raw";
import mail from "@material-symbols/svg-400/rounded/mail.svg?raw";
import person from "@material-symbols/svg-400/rounded/person.svg?raw";
import check from "@material-symbols/svg-400/rounded/check.svg?raw";
import close from "@material-symbols/svg-400/rounded/close.svg?raw";
import contentCopy from "@material-symbols/svg-400/rounded/content_copy.svg?raw";
import edit from "@material-symbols/svg-400/rounded/edit.svg?raw";
import eventUpcoming from "@material-symbols/svg-400/rounded/event_upcoming.svg?raw";
import groups from "@material-symbols/svg-400/rounded/groups.svg?raw";
import home from "@material-symbols/svg-400/rounded/home.svg?raw";
import key from "@material-symbols/svg-400/rounded/key.svg?raw";
import logout from "@material-symbols/svg-400/rounded/logout.svg?raw";
import menu from "@material-symbols/svg-400/rounded/menu.svg?raw";
import moreVert from "@material-symbols/svg-400/rounded/more_vert.svg?raw";
import personAdd from "@material-symbols/svg-400/rounded/person_add.svg?raw";
import personRemove from "@material-symbols/svg-400/rounded/person_remove.svg?raw";
import send from "@material-symbols/svg-400/rounded/send.svg?raw";
import share from "@material-symbols/svg-400/rounded/share.svg?raw";
import visibility from "@material-symbols/svg-400/rounded/visibility.svg?raw";
import visibilityOff from "@material-symbols/svg-400/rounded/visibility_off.svg?raw";
import libraryMusic from "@material-symbols/svg-400/rounded/library_music.svg?raw";
import arrowBack from "@material-symbols/svg-400/rounded/arrow_back.svg?raw";
import add from "@material-symbols/svg-400/rounded/add.svg?raw";
import remove from "@material-symbols/svg-400/rounded/remove.svg?raw";
import search from "@material-symbols/svg-400/rounded/search.svg?raw";
import uploadFile from "@material-symbols/svg-400/rounded/upload_file.svg?raw";
import contentPaste from "@material-symbols/svg-400/rounded/content_paste.svg?raw";
import error from "@material-symbols/svg-400/rounded/error.svg?raw";
import checkCircle from "@material-symbols/svg-400/rounded/check_circle.svg?raw";
import excluir from "@material-symbols/svg-400/rounded/delete.svg?raw";
import audioFile from "@material-symbols/svg-400/rounded/audio_file.svg?raw";
import download from "@material-symbols/svg-400/rounded/download.svg?raw";
import playArrow from "@material-symbols/svg-400/rounded/play_arrow.svg?raw";
import pause from "@material-symbols/svg-400/rounded/pause.svg?raw";

const SVGS = {
  cake, hourglass_top: hourglassTop, lock, lock_reset: lockReset, mail, person,
  check, close, content_copy: contentCopy, edit, event_upcoming: eventUpcoming, groups, home, key, logout, menu,
  more_vert: moreVert, person_add: personAdd, person_remove: personRemove, send, share, visibility,
  visibility_off: visibilityOff,
  library_music: libraryMusic, arrow_back: arrowBack, add, remove, search, upload_file: uploadFile, content_paste: contentPaste, error, check_circle: checkCircle, delete: excluir, audio_file: audioFile, download, play_arrow: playArrow, pause,
};

export type NomeIcone = keyof typeof SVGS;

/** O que fica entre <svg ...> e </svg> no arquivo original. */
const miolo = (svg: string) => svg.slice(svg.indexOf(">") + 1, svg.lastIndexOf("</svg>"));

export function Icone({ nome, tamanho = 24 }: { nome: NomeIcone; tamanho?: number }) {
  return (
    <svg className="icone" width={tamanho} height={tamanho} viewBox="0 -960 960 960" fill="currentColor"
      aria-hidden="true" focusable="false" dangerouslySetInnerHTML={{ __html: miolo(SVGS[nome]) }} />
  );
}
