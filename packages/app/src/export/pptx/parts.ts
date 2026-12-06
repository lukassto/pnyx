// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { ROOT_NS, XML_HEAD } from './xml';

const GROUP =
  '<p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr><p:grpSpPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="0" cy="0"/><a:chOff x="0" y="0"/><a:chExt cx="0" cy="0"/></a:xfrm></p:grpSpPr>';
const MAP =
  'bg1="lt1" tx1="dk1" bg2="lt2" tx2="dk2" accent1="accent1" accent2="accent2" accent3="accent3" accent4="accent4" accent5="accent5" accent6="accent6" hlink="hlink" folHlink="folHlink"';
const BACKGROUND = '<p:bg><p:bgRef idx="1001"><a:schemeClr val="bg1"/></p:bgRef></p:bg>';

/** The first id of a slide master. The layout takes the next one, slides count from 256. */
export const IDS = { master: 2_147_483_648, layout: 2_147_483_649, firstSlide: 256 } as const;

export const GROUP_TREE = GROUP;

export const slideMaster = (): string =>
  `${XML_HEAD}<p:sldMaster ${ROOT_NS}><p:cSld>${BACKGROUND}<p:spTree>${GROUP}</p:spTree></p:cSld><p:clrMap ${MAP}/><p:sldLayoutIdLst><p:sldLayoutId id="${IDS.layout}" r:id="rId1"/></p:sldLayoutIdLst></p:sldMaster>`;

export const slideLayout = (): string =>
  `${XML_HEAD}<p:sldLayout ${ROOT_NS} type="blank" preserve="1"><p:cSld name="Blank"><p:spTree>${GROUP}</p:spTree></p:cSld><p:clrMapOvr><a:masterClrMapping/></p:clrMapOvr></p:sldLayout>`;

const placeholder = (id: number, name: string, ph: string, box: string): string =>
  `<p:sp><p:nvSpPr><p:cNvPr id="${id}" name="${name}"/><p:cNvSpPr><a:spLocks noGrp="1"/></p:cNvSpPr><p:nvPr>${ph}</p:nvPr></p:nvSpPr><p:spPr>${box}</p:spPr></p:sp>`;

const frame = (x: number, y: number, w: number, h: number): string =>
  `<a:xfrm><a:off x="${x}" y="${y}"/><a:ext cx="${w}" cy="${h}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom>`;

/** The notes master has the two places a notes page needs: the slide image and the notes text. */
export const notesMaster = (): string =>
  `${XML_HEAD}<p:notesMaster ${ROOT_NS}><p:cSld>${BACKGROUND}<p:spTree>${GROUP}${placeholder(2, 'Slide Image Placeholder 1', '<p:ph type="sldImg" idx="2"/>', frame(685800, 1143000, 5486400, 3086100))}${placeholder(3, 'Notes Placeholder 2', '<p:ph type="body" sz="quarter" idx="3"/>', frame(685800, 4400550, 5486400, 3600450))}</p:spTree></p:cSld><p:clrMap ${MAP}/></p:notesMaster>`;
