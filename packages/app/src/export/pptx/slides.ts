// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { GROUP_TREE } from './parts';
import { ROOT_NS, XML_HEAD, esc } from './xml';

/** A slide that is one picture over the whole page, named after the slide title. */
export function slideXml(
  name: string,
  description: string,
  size: { w: number; h: number },
): string {
  return `${XML_HEAD}<p:sld ${ROOT_NS}><p:cSld name="${esc(name)}"><p:spTree>${GROUP_TREE}<p:pic><p:nvPicPr><p:cNvPr id="2" name="Slide image" descr="${esc(description)}"/><p:cNvPicPr><a:picLocks noChangeAspect="1"/></p:cNvPicPr><p:nvPr/></p:nvPicPr><p:blipFill><a:blip r:embed="rId2"/><a:stretch><a:fillRect/></a:stretch></p:blipFill><p:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="${size.w}" cy="${size.h}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></p:spPr></p:pic></p:spTree></p:cSld><p:clrMapOvr><a:masterClrMapping/></p:clrMapOvr></p:sld>`;
}

const paragraph = (line: string): string =>
  line === ''
    ? '<a:p/>'
    : `<a:p><a:r><a:rPr lang="en-US" dirty="0"/><a:t>${esc(line)}</a:t></a:r></a:p>`;

/** The notes page of a slide. Each line of the notes is a paragraph. */
export function notesXml(notes: string): string {
  const lines = notes.replaceAll('\r\n', '\n').split('\n');
  return `${XML_HEAD}<p:notes ${ROOT_NS}><p:cSld><p:spTree>${GROUP_TREE}<p:sp><p:nvSpPr><p:cNvPr id="2" name="Slide Image Placeholder 1"/><p:cNvSpPr><a:spLocks noGrp="1" noRot="1" noChangeAspect="1"/></p:cNvSpPr><p:nvPr><p:ph type="sldImg"/></p:nvPr></p:nvSpPr><p:spPr/></p:sp><p:sp><p:nvSpPr><p:cNvPr id="3" name="Notes Placeholder 2"/><p:cNvSpPr><a:spLocks noGrp="1"/></p:cNvSpPr><p:nvPr><p:ph type="body" idx="1"/></p:nvPr></p:nvSpPr><p:spPr/><p:txBody><a:bodyPr/><a:lstStyle/>${lines.map(paragraph).join('')}</p:txBody></p:sp></p:spTree></p:cSld><p:clrMapOvr><a:masterClrMapping/></p:clrMapOvr></p:notes>`;
}
