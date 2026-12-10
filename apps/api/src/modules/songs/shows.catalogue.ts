export const SHOW_GENRES = {
  web: 'Web series',
  comedy: 'Comedy',
  crime: 'Crime and mystery',
  myth: 'Ramayan, Krishna and more',
  kids: '90s and fantasy',
  drama: 'Family and romance',
  horror: 'Horror',
} as const;
type Genre = keyof typeof SHOW_GENRES;

/** Official channels the shows come from, found by handle on 2026-12-08. Only their videos count. */
const SHOW_CHANNELS = new Set([
  'UCNJcSUSzUeFm8W9P7UUlSeQ', // The Viral Fever
  'UCC89oVFqenaffhBoyqxd6qw', // Dice Media
  'UCdxbhKxr8pyWTx1ExCSmJRw', // Girliyapa
  'UCTlnaHHQ75zlDg_fLr7tGEg', // The Timeliners
  'UCsgWoBLs-ykdP8QiBzvXRag', // The Zoom Studios
  'UCHRKeZyKs_eycj9RD6Sm3rw', // Ultra TV Series
  'UCNyeSfUfffmJXwA2_tmNG9A', // The Screen Patti
  'UC6-F5tO8uklgE9Zy8IvbdFw', // Sony SAB
  'UCnSFZ-olBoLGLRUS_3RI2Aw', // Taarak Mehta Ka Ooltah Chashmah (Neela Film Productions)
  'UCpEhnqL0y41EpW2TvWAHD7Q', // SET India
  'UC5crEdQIbHcsVwOILpJrXHQ', // Shemaroo TV
  'UCNzmmbXIbMzlqE8nD1PBXfg', // Dangal TV
  'UCppHT7SZKKvar4Oc9J4oljQ', // Zee TV
  'UCFMFB7_Ik8jBnCwSuh295wA', // Tilak
  'UCw7xjxzbMwgBSmbeYwqYRMg', // Sony PAL
  'UCNgx85ht8gMrTbZSePqpKBQ', // Sagar Pictures
]);
export const isShowChannel = (channelId: string) => SHOW_CHANNELS.has(channelId);

type Season = string | string[];

export interface ShowSource {
  key: string;
  title: string;
  genre: Genre;
  /** One entry per season. A list of playlists becomes one season, joined by episode number. */
  playlists: Season[];
}

/**
 * Picked by hand on 2026-12-08, long serials joined from more playlists on 2026-12-10: full episodes that may be embedded and play in India.
 * Star and Colors shows are missing because those channels block their episodes in India.
 */
const rows: [key: string, title: string, genre: Genre, playlists: Season[]][] = [
  ['aspirants', 'Aspirants', 'web', ['PLTB0eCoUXErY_KvRNKOERQtYSDPjOb8jw']],
  ['kota-factory', 'Kota Factory', 'web', ['PLTB0eCoUXErb7pV0Sj1hXWrxerSZX1qgh']],
  [
    'very-parivarik',
    'Very Parivarik',
    'web',
    ['PLTB0eCoUXErabxwB5K8CMjLwzwPQFPoO9', 'PLTB0eCoUXErbugnulvsPDl4rgXABycCLe'],
  ],
  [
    'operation-mbbs',
    'Operation MBBS',
    'web',
    ['PL4x7Of-X4XhhZ9VLUQlD_RlWdkrFWjMl9', 'PL4x7Of-X4XhgeJrU5OIXKd-yMNdDEDjRx'],
  ],
  [
    'what-the-folks',
    'What The Folks',
    'web',
    [
      'PL4x7Of-X4XhiK_gmCcJF8xfrlQN_46nmj',
      'PL4x7Of-X4Xhh1aUayBL_h4NeMus6WivVT',
      'PL4x7Of-X4Xhi71rDiLKONZfg9pSAyTxCj',
      'PL4x7Of-X4XhirNk-UqcY1bK-hJypJ44-Z',
    ],
  ],
  ['little-things', 'Little Things', 'web', ['PL4x7Of-X4Xhhdfqf9FkR9r1sPnfy8Bd_n']],
  [
    'adulting',
    'Adulting',
    'web',
    [
      'PL4x7Of-X4XhhvjYvjNEesfh0zZfsw3WgE',
      'PL4x7Of-X4XhihdpCA1wCUNB6KEp1FNVms',
      'PL4x7Of-X4XhhYGTzvwb45LePpHOlw1E66',
    ],
  ],
  [
    'please-find-attached',
    'Please Find Attached',
    'web',
    ['PL4x7Of-X4Xhg6s9C4ft6BRmIw1nxrLnOF', 'PL4x7Of-X4XhiMF6SMt730TilXfHmNcVys'],
  ],
  ['sandeep-bhaiya', 'Sandeep Bhaiya', 'web', ['PLTB0eCoUXErbA105ErhIUqAFE5-9VsfRs']],
  ['girls-hostel', 'Girls Hostel', 'web', ['PL4_9Aa96xokcNPcel_sXKCbqngN7lJpGD']],
  ['ncr-days', 'NCR Days', 'web', ['PLAn0Fncn23Vg']],
  [
    'family-kirana-store',
    'Family Kirana Store',
    'web',
    ['PLHtTKVLgyDAs', 'PLPuzSLSL35iw', 'PLLno8jY3GdF0'],
  ],
  ['medical-dreams', 'Medical Dreams', 'web', ['PL4_9Aa96xokfWu7KKcB_qUIGfFKejqN4P']],
  ['saas-bahu-achaar-pvt-ltd', 'Saas Bahu Achaar Pvt Ltd', 'web', ['PLNUtJwQEYTP0']],
  ['sk-sir-ki-class', 'SK Sir Ki Class', 'web', ['PLTB0eCoUXErbAQxDJWBh7C2pLeaohJJjz']],
  ['clutch', 'Clutch', 'web', ['PL4x7Of-X4XhhzscNSheO1PXmZHSe69ybH']],
  ['home-sweet-office', 'Home Sweet Office', 'web', ['PL4x7Of-X4XhgVWaRcIiLz_E7WTD_lwo92']],
  [
    'guri-dhairya-ki-love-story',
    'Guri Dhairya Ki Love Story',
    'web',
    ['PLTB0eCoUXEraoCPTxCae7HIrpA-UDL37a'],
  ],
  [
    'the-reunion',
    'The Reunion',
    'web',
    ['PLcUQLQkgCREb0Sg4ZKG1FH2EeB0VZ1URZ', 'PLcUQLQkgCREb392i_hoqIXQUIKHHwyglj'],
  ],
  ['the-holiday', 'The Holiday', 'web', ['PLcUQLQkgCREZGriuvQC3ARTVVUbjxNYtz']],
  ['happily-ever-after', 'Happily Ever After', 'web', ['PLcUQLQkgCREb9_x9NwACfPP9mnJmTs_3S']],
  ['arranged-couple', 'Arranged Couple', 'web', ['PL4_9Aa96xokcQ9GBMngeQfX5Vdnx21XM5']],
  ['afk', 'AFK: Away From Keyboard', 'web', ['PL4x7Of-X4XhjBc99lm_a4KAEMFAUMRzD8']],
  ['arranged-patch-up', 'Arranged Patch Up', 'web', ['PL4x7Of-X4XhgX8MZGRJTbN2D7NrVIzX_s']],
  ['unbachelored', 'Unbachelored', 'web', ['PL4x7Of-X4XhjjKbu5GiuNEQtKl6nTHlmF']],
  ['ye-saali-naukri', 'Ye Saali Naukri', 'web', ['PL4x7Of-X4XhifV7ZrysLOMHszCSElvDIU']],
  ['almost-together', 'Almost Together', 'web', ['PLbZboRRHE3b30YSyJOexKSVBljJplRe4k']],
  ['baarish', 'Baarish', 'web', ['PLIhvrpwTgKyp4telWWsyvehhDkU65MkOK']],
  ['broken-but-beautiful', 'Broken But Beautiful', 'web', ['PLIhvrpwTgKyoL8qyG9f69mBfCgOtyfY7C']],
  ['the-test-case', 'The Test Case', 'web', ['PLIhvrpwTgKyqdn9_kn9MPwoEUZ1Gjv7DA']],
  ['mom-co', 'Mom & Co', 'web', ['PLcUQLQkgCREaL9xFkN_nFJJnzsgd48uPQ']],
  ['ready-2-mingle', 'Ready 2 Mingle', 'web', ['PLcUQLQkgCREaG1eHf006b_0ARJGO6MR2k']],
  ['patna-hostel-in-pune', 'Patna Hostel In Pune', 'web', ['PLcxtukvbdUtCJw4oycW_2jTYSzbig0W7x']],
  [
    'taarak-mehta-ka-ooltah-chashmah',
    'Taarak Mehta Ka Ooltah Chashmah',
    'comedy',
    [
      [
        'PLPbh-P_C0BzSKo8X_EiY0WewaBlNt49g3',
        'PLPbh-P_C0BzS9YiVFrRQTqXbL_0GHMwUH',
        'PL6Rtnh6YJK7ZFhouqhrvP3Sx0U7qxdzJi',
        'PL6Rtnh6YJK7Zfu1x9Bd1UqLwUxhZ1oBJh',
        'PL6Rtnh6YJK7a9qK5jTtOQBXq2lZrUe7Fe',
        'PL6Rtnh6YJK7YOCGJFdVoKmPRTqlIXrkla',
        'PL6Rtnh6YJK7ZaZJCb4GsQXpFp_wkfKCwW',
        'PL6Rtnh6YJK7bTwhYpb1ApGf-HXsWidmcG',
      ],
    ],
  ],
  [
    'bhabiji-ghar-par-hain',
    'Bhabiji Ghar Par Hain',
    'comedy',
    [
      'PLIhvrpwTgKyrhfnxFu0sLOf4umDUGc1m-',
      'PLIhvrpwTgKyrA1-UNkZIf83H5GxTvCrZK',
      'PLIhvrpwTgKypVwd3GU03fZUDM1KwXx3rj',
    ],
  ],
  [
    'happu-ki-ultan-paltan',
    'Happu Ki Ultan Paltan',
    'comedy',
    ['PLIhvrpwTgKyowDFo4Bp7BNUInv1lLyrmj'],
  ],
  [
    'the-kapil-sharma-show',
    'The Kapil Sharma Show',
    'comedy',
    ['PLzufeTFnhupyfZsgGitPLT7FEm3L2jZsu'],
  ],
  [
    'wagle-ki-duniya',
    'Wagle Ki Duniya',
    'comedy',
    [
      [
        'PL6Rtnh6YJK7ZeTQxbPKueIURrgmet3bFk',
        'PL6Rtnh6YJK7YkTJ2bItrABpfHkVc0d7AA',
        'PL6Rtnh6YJK7auXfJyLgTTHY0PL1aPNDRx',
      ],
    ],
  ],
  ['maddam-sir', 'Maddam Sir', 'comedy', ['PL6Rtnh6YJK7b5cZhAf5s-a8BZAoiGePqE']],
  ['tenali-rama', 'Tenali Rama', 'comedy', ['PL6Rtnh6YJK7bvFUotvb0slCcy0oJlGnkC']],
  [
    'chidiya-ghar',
    'Chidiya Ghar',
    'comedy',
    [
      [
        'PL6Rtnh6YJK7af99Po-v9fmwdOViIHHHIH',
        'PL6Rtnh6YJK7YZ805ZMYiw5yOypr22b--Q',
        'PL6Rtnh6YJK7ZKOSbDflAiXSA8E13Nb3rk',
        'PL6Rtnh6YJK7ZuENwtZ7hMqwm3JckjwlDG',
        'PL51ECF25DFD881014',
      ],
    ],
  ],
  [
    'lapataganj-phir-ek-baar',
    'Lapataganj Phir Ek Baar',
    'comedy',
    [
      [
        'PL6Rtnh6YJK7ae8nUsM3NKaFB-bilT-_N2',
        'PL6Rtnh6YJK7YCiSzMsyyXLOYQBmWlkRSj',
        'PL6Rtnh6YJK7ZyG5n3pprj0MYWk9yq8HKP',
      ],
    ],
  ],
  [
    'badi-door-se-aaye-hain',
    'Badi Door Se Aaye Hain',
    'comedy',
    ['PLlNHEsFhS-kVkQtOj2rYfHfIxUlFD1cPs'],
  ],
  [
    'cid',
    'CID',
    'crime',
    [
      [
        'PLzufeTFnhupzpgANBPaZD2B4hqOj5lC3F',
        'PLzufeTFnhupxRXGzY2in5Z6fjmU_td4QF',
        'PLzufeTFnhupxJVKvKspsCb4Gm9d3TXUSE',
      ],
    ],
  ],
  ['cid-season-2', 'CID Season 2', 'crime', ['PLcv2nKXeY99g']],
  ['crime-patrol', 'Crime Patrol', 'crime', ['PLzufeTFnhupzBi22rTZgQbnRMWVCrUEvP']],
  ['crime-patrol-2026', 'Crime Patrol 2026', 'crime', ['PLd1SzjaJXE2s']],
  ['crime-alert', 'Crime Alert', 'crime', ['PLYxF_A4KfsmliOiYU836Wtpt3MqfVfVIu']],
  ['agent-raghav', 'Agent Raghav', 'crime', ['PLIhvrpwTgKyq0bwtz4qUk5GIwEg0h4fGw']],
  ['reporters', 'Reporters', 'crime', ['PLlNHEsFhS-kU1eEZobKgSnpRHKIMkIcXo']],
  ['aahat', 'Aahat', 'horror', ['PLzufeTFnhupyE0Yq7UxJthtnEP3CTvUoV']],
  ['fear-files', 'Fear Files', 'horror', ['PLVqBLRhC9UzH5UzlJRRxvvfY64kQWyRyt']],
  ['zee-horror-show', 'Zee Horror Show', 'horror', ['PLVqBLRhC9UzFp0ok_-VS95SCJ_4TRI14a']],
  ['ramayan', 'Ramayan (Ramanand Sagar)', 'myth', ['PLFPJRCFRDARSfz9y9YPMG_tCTSeYeGNA3']],
  ['shri-krishna', 'Shri Krishna (Ramanand Sagar)', 'myth', ['PLFPJRCFRDARR9IkjkVi6O9ue5DjKiKtkI']],
  ['jai-hanuman', 'Jai Hanuman', 'myth', ['PLIhvrpwTgKyqUo9BdgD9vcLCoLR14xYXy']],
  ['shrimad-ramayan', 'Shrimad Ramayan', 'myth', ['PL6Rtnh6YJK7b5cCEqOwgIYQutwCXAZd_O']],
  ['vighnaharta-ganesh', 'Vighnaharta Ganesh', 'myth', ['PLfyXOEyr93G0-rfnz_1GQXZ3vPSk_MmgD']],
  [
    'mere-sai',
    'Mere Sai',
    'myth',
    [['PLzufeTFnhupxlh4KueEKataEXpzeZA3g7', 'PLzufeTFnhupz9L_mykvJ3iaAmv9E2nKll']],
  ],
  ['sai-baba', 'Sai Baba', 'myth', ['PLqmdsOwstpJdETYSVEhAVBgxGNPEPCrZw']],
  [
    'ramayan-sabke-jeevan-ka-aadhar',
    'Ramayan: Sabke Jeevan Ka Aadhar',
    'myth',
    ['PLVqBLRhC9UzGnLYQQ4HIWCDkmnyT62Zpk'],
  ],
  ['kaamdhenu-gaumata', 'Kaamdhenu Gaumata', 'myth', ['PLaRzlhYtWOwU']],
  ['shaktimaan', 'Shaktimaan', 'kids', ['PLIhvrpwTgKyo4QrsMNLKX6ntcHyX21_r1']],
  ['alif-laila', 'Alif Laila', 'kids', ['PLqmdsOwstpJfOtjWGMFTGMruqQV7C5XoL']],
  [
    'baalveer',
    'Baalveer',
    'kids',
    [
      [
        'PLfyXOEyr93G1gnheJr1C5GeR4ShVQFsYi',
        'PLfyXOEyr93G0WFE_ADLbFGhSvOp6MhpbY',
        'PLfyXOEyr93G2ljX85SzFPdVaVaE4SYzRI',
      ],
    ],
  ],
  ['baalveer-returns', 'Baalveer Returns', 'kids', ['PLfyXOEyr93G2byf601kGd8cL-oqpkVm5j']],
  ['aladdin', 'Aladdin', 'kids', ['PL6Rtnh6YJK7Z-EqrUMCxZQ3hW6VkB6VHd']],
  [
    'hero-gayab-mode-on',
    'Hero: Gayab Mode On',
    'kids',
    [['PL6Rtnh6YJK7aYV5sdkfIy2J17kbJ8zDdn', 'PL6Rtnh6YJK7bE9XmBujlIU2R3TZV7iExL']],
  ],
  ['malgudi-ke-kisse', 'Malgudi Ke Kisse', 'kids', ['PLIhvrpwTgKyoTVhBCoI-2t1qkmQNiWU43']],
  [
    'raja-aur-rancho',
    'Raja Aur Rancho',
    'kids',
    [['PLIhvrpwTgKyq_vX5GjxBEhCg4NtgX2jmn', 'PLIhvrpwTgKyqLWNZ5RHoYJ2EMTqiIPl1a']],
  ],
  ['jodha-akbar', 'Jodha Akbar', 'drama', ['PLVqBLRhC9UzEv_TwZx4uJnPLbAQbxbVco']],
  ['pavitra-rishta', 'Pavitra Rishta', 'drama', ['PLVqBLRhC9UzHUMLLUMFJnJ9frSyWuIurd']],
  [
    'bade-achhe-lagte-hain',
    'Bade Achhe Lagte Hain',
    'drama',
    ['PLzufeTFnhupwTJviPKt8u0HnOiZzySxV7'],
  ],
  ['kasamh-se', 'Kasamh Se', 'drama', ['PLVqBLRhC9UzEZbCjeCqcqMf0hH7NaoCNo']],
  [
    'banoo-main-teri-dulhann',
    'Banoo Main Teri Dulhann',
    'drama',
    ['PLVqBLRhC9UzEd_JJPZIs_VXgCF4sVva9J'],
  ],
  ['kuch-toh-log-kahenge', 'Kuch Toh Log Kahenge', 'drama', ['PLlNHEsFhS-kVqTk8wqVacJ4D0zlVUGfCT']],
  ['afsar-bitiya', 'Afsar Bitiya', 'drama', ['PLIhvrpwTgKyprDGWPNpusmkD0hogwZ9hQ']],
  ['dil-hi-toh-hai', 'Dil Hi Toh Hai', 'drama', ['PLIhvrpwTgKyp-idWw8yMXbBH4vxv3l-pR']],
  ['kitni-mohabbat-hai', 'Kitni Mohabbat Hai', 'drama', ['PLYxF_A4KfsmlUNZX16b7Igys-rtQvpTPw']],
  ['pati-brahmachari', 'Pati Brahmachari', 'drama', ['PLFth82yBWT9s']],
  [
    'ishq-ki-dastaan-naagmani',
    'Ishq Ki Dastaan Naagmani',
    'drama',
    [['PLYxF_A4KfsmlevH3MQkX7mCj74ksiRmQq', 'PLYxF_A4Kfsmk74pipHMN4PjN-sMJKjnjk']],
  ],
  ['agnichakra', 'Agnichakra', 'drama', ['PLVqBLRhC9UzGzghYCCT5-5lcM4YPPtomT']],
  ['1857-kranti', '1857 Kranti', 'drama', ['PLIhvrpwTgKyotv0geGxzfOxw1BKssRAtk']],
  ['shobha-somnath-ki', 'Shobha Somnath Ki', 'drama', ['PLVqBLRhC9UzFQ0Cw0Pm6tH6a4D5Shkfqm']],
];
/** Other spellings of a name, for titles that use only them. */
const ALSO_CALLED: Record<string, string[]> = { cid: ['सीआईडी'], baalveer: ['baal veer'] };
/** Words that mark a different show with a similar name. */
const OTHER_SHOW: Record<string, RegExp> = { baalveer: /returns/i };
const NAME_FILLER = new Set(['the', 'aur', 'and', 'hai', 'hain', 'phir', 'mode']);

/**
 * True when a title names the show. Channels mix other shows into their playlists, so videos
 * from joined playlists must say which show they belong to.
 */
export function namesShow(show: Pick<ShowSource, 'key' | 'title'>, title: string): boolean {
  const text = title.toLowerCase();
  const names = show.title
    .toLowerCase()
    .split(/[^\p{L}\p{N}]+/u)
    .filter((word) => word.length >= 3 && !NAME_FILLER.has(word));
  if (OTHER_SHOW[show.key]?.test(title)) return false;
  return [...names, ...(ALSO_CALLED[show.key] ?? [])].some((name) =>
    new RegExp(`(^|[^\\p{L}\\p{M}])${name}($|[^\\p{L}\\p{M}])`, 'u').test(text),
  );
}

export const SHOWS: ShowSource[] = rows.map(([key, title, genre, playlists]) => ({
  key,
  title,
  genre,
  playlists,
}));
