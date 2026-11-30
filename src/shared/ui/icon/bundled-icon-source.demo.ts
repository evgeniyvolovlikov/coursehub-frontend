import icon14 from '../../../../public/icons/arrow-left.svg' with { loader: 'text' };
import icon30 from '../../../../public/icons/arrow-right-from-square.svg' with { loader: 'text' };
import icon13 from '../../../../public/icons/arrow-right.svg' with { loader: 'text' };
import icon43 from '../../../../public/icons/arrow-rotate-left.svg' with { loader: 'text' };
import icon44 from '../../../../public/icons/arrow-up.svg' with { loader: 'text' };
import icon17 from '../../../../public/icons/bars.svg' with { loader: 'text' };
import icon48 from '../../../../public/icons/bell.svg' with { loader: 'text' };
import icon15 from '../../../../public/icons/book-open.svg' with { loader: 'text' };
import icon9 from '../../../../public/icons/check.svg' with { loader: 'text' };
import icon29 from '../../../../public/icons/chevron-down.svg' with { loader: 'text' };
import icon39 from '../../../../public/icons/circle-check.svg' with { loader: 'text' };
import icon24 from '../../../../public/icons/circle-info-fill.svg' with { loader: 'text' };
import icon33 from '../../../../public/icons/circle-play.svg' with { loader: 'text' };
import icon23 from '../../../../public/icons/circle-xmark-fill.svg' with { loader: 'text' };
import icon11 from '../../../../public/icons/clock.svg' with { loader: 'text' };
import icon35 from '../../../../public/icons/code.svg' with { loader: 'text' };
import icon47 from '../../../../public/icons/comment.svg' with { loader: 'text' };
import icon6 from '../../../../public/icons/credit-card.svg' with { loader: 'text' };
import icon50 from '../../../../public/icons/download.svg' with { loader: 'text' };
import icon12 from '../../../../public/icons/envelope.svg' with { loader: 'text' };
import icon4 from '../../../../public/icons/eye-closed.svg' with { loader: 'text' };
import icon3 from '../../../../public/icons/eye-opened.svg' with { loader: 'text' };
import icon36 from '../../../../public/icons/file-code.svg' with { loader: 'text' };
import icon37 from '../../../../public/icons/file-text.svg' with { loader: 'text' };
import icon8 from '../../../../public/icons/floppy-disk.svg' with { loader: 'text' };
import icon26 from '../../../../public/icons/gear.svg' with { loader: 'text' };
import icon40 from '../../../../public/icons/graduation-cap.svg' with { loader: 'text' };
import icon46 from '../../../../public/icons/heart-fill.svg' with { loader: 'text' };
import icon45 from '../../../../public/icons/heart.svg' with { loader: 'text' };
import icon51 from '../../../../public/icons/link.svg' with { loader: 'text' };
import icon38 from '../../../../public/icons/list-check.svg' with { loader: 'text' };
import icon10 from '../../../../public/icons/lock.svg' with { loader: 'text' };
import icon18 from '../../../../public/icons/logo-github.svg' with { loader: 'text' };
import icon19 from '../../../../public/icons/logo-google.svg' with { loader: 'text' };
import icon20 from '../../../../public/icons/logo-yandex.svg' with { loader: 'text' };
import icon2 from '../../../../public/icons/logo.svg' with { loader: 'text' };
import icon31 from '../../../../public/icons/monitor.svg' with { loader: 'text' };
import icon1 from '../../../../public/icons/moon.svg' with { loader: 'text' };
import icon7 from '../../../../public/icons/pencil-to-square.svg' with { loader: 'text' };
import icon25 from '../../../../public/icons/person-fill.svg' with { loader: 'text' };
import icon5 from '../../../../public/icons/person.svg' with { loader: 'text' };
import icon32 from '../../../../public/icons/play-fill.svg' with { loader: 'text' };
import icon52 from '../../../../public/icons/printer.svg' with { loader: 'text' };
import icon28 from '../../../../public/icons/receipt.svg' with { loader: 'text' };
import icon42 from '../../../../public/icons/smartphone.svg' with { loader: 'text' };
import icon41 from '../../../../public/icons/speedometer.svg' with { loader: 'text' };
import icon49 from '../../../../public/icons/star.svg' with { loader: 'text' };
import icon0 from '../../../../public/icons/sun.svg' with { loader: 'text' };
import icon27 from '../../../../public/icons/trash-bin.svg' with { loader: 'text' };
import icon22 from '../../../../public/icons/triangle-exclamation-fill.svg' with { loader: 'text' };
import icon21 from '../../../../public/icons/triangle-exclamation.svg' with { loader: 'text' };
import icon34 from '../../../../public/icons/video.svg' with { loader: 'text' };
import icon16 from '../../../../public/icons/xmark.svg' with { loader: 'text' };
import type { IconName } from './icon.types';

// Only demo embeds these existing icons, so HttpBackend makes no SVG requests.
const icons = {
    sun: icon0,
    moon: icon1,
    logo: icon2,
    'eye-opened': icon3,
    'eye-closed': icon4,
    person: icon5,
    'credit-card': icon6,
    'pencil-to-square': icon7,
    'floppy-disk': icon8,
    check: icon9,
    lock: icon10,
    clock: icon11,
    envelope: icon12,
    'arrow-right': icon13,
    'arrow-left': icon14,
    'book-open': icon15,
    xmark: icon16,
    bars: icon17,
    'logo-github': icon18,
    'logo-google': icon19,
    'logo-yandex': icon20,
    'triangle-exclamation': icon21,
    'triangle-exclamation-fill': icon22,
    'circle-xmark-fill': icon23,
    'circle-info-fill': icon24,
    'person-fill': icon25,
    gear: icon26,
    'trash-bin': icon27,
    receipt: icon28,
    'chevron-down': icon29,
    'arrow-right-from-square': icon30,
    monitor: icon31,
    'play-fill': icon32,
    'circle-play': icon33,
    video: icon34,
    code: icon35,
    'file-code': icon36,
    'file-text': icon37,
    'list-check': icon38,
    'circle-check': icon39,
    'graduation-cap': icon40,
    speedometer: icon41,
    smartphone: icon42,
    'arrow-rotate-left': icon43,
    'arrow-up': icon44,
    heart: icon45,
    'heart-fill': icon46,
    comment: icon47,
    bell: icon48,
    star: icon49,
    download: icon50,
    link: icon51,
    printer: icon52,
} satisfies Record<Exclude<IconName, 'ngalg-logo'>, string>;

export const BUNDLED_ICON_SOURCE = (name: IconName): Promise<string> =>
    Promise.resolve(name === 'ngalg-logo' ? icons.logo : icons[name]);
