import fs from 'node:fs/promises';
import path from 'node:path';
import { HIDZU_CONTACT_ACTOR_MANIFEST, HIDZU_EPISODE_ACTOR_MANIFEST } from '../../src/content/characters/spriteManifest';
import { decodeRgbaPng, extractRgbaRegion, measureAlpha, sha256Hex } from './rgbaPng';

/** Validate the additional contact atlas without replacing the canonical roster validator. */
export async function validateHidzuContacts(appRoot:string):Promise<string[]> {
  const errors:string[]=[];
  try{
    const manifest=HIDZU_CONTACT_ACTOR_MANIFEST;
    const castPath=path.join(appRoot,'public',HIDZU_EPISODE_ACTOR_MANIFEST.path);
    const cast=decodeRgbaPng(await fs.readFile(castPath));
    if(cast.width!==1024||cast.height!==1536)errors.push('HIDZU accepted cast: expected 24 registered 256px frames');
    for(const [folder,expected] of [['hidzu-cast',['atlas.png','portrait.png','source.json']],['hidzu-contacts',['atlas.png','source.json']]] as const){
      const actual=await fs.readdir(path.join(appRoot,'public','characters',folder));
      if(actual.sort().join(',')!==[...expected].sort().join(','))errors.push(`HIDZU ${folder}: unexpected asset inventory`);
    }
    const bytes=await fs.readFile(path.join(appRoot,'public',manifest.path));
    const source=JSON.parse(await fs.readFile(path.join(appRoot,'public',manifest.metadata),'utf8')) as {sha256:string;alpha:boolean;frames:Array<{x:number;y:number;width:number;height:number;originX:number}>};
    const image=decodeRgbaPng(bytes);
    if(sha256Hex(bytes)!==source.sha256)errors.push('HIDZU contacts: source checksum mismatch');
    if(!source.alpha||source.frames.length!==16)errors.push('HIDZU contacts: expected 16 transparent registered frames');
    source.frames.forEach((frame,index)=>{
      if(![frame.x,frame.y,frame.width,frame.height].every(Number.isInteger)||frame.x<0||frame.y<0||frame.width<1||frame.height<1||frame.x+frame.width>image.width||frame.y+frame.height>image.height||frame.originX<0||frame.originX>1){errors.push(`HIDZU contact frame ${index}: invalid region or foot anchor`);return;}
      const alpha=measureAlpha(extractRgbaRegion(image,frame.x,frame.y,frame.width,frame.height),64);
      if(alpha.alphaBounds.height<frame.height-2||alpha.alphaPixelCount<2000)errors.push(`HIDZU contact frame ${index}: incomplete human silhouette`);
    });
  }catch(error){errors.push(`HIDZU contacts: ${error instanceof Error?error.message:String(error)}`);}
  return errors;
}
