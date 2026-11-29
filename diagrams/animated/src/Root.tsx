import {Composition} from 'remotion';
import {Poster} from './Poster';
import type {Spec} from './types';
import content from '../content.json';
// JSON arrays are inferred as string[]; validate-spec.mjs checks the tuple lengths before export.
export const RemotionRoot=()=> <Composition id="Explainer" component={Poster} width={1080} height={1920} fps={30} durationInFrames={360} defaultProps={{spec:content as unknown as Spec}} calculateMetadata={({props})=>({fps:props.spec.fps,durationInFrames:Math.round(props.spec.fps*props.spec.durationSeconds)})}/>;
