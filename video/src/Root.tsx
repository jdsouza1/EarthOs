import { Composition, type CalculateMetadataFunction } from 'remotion';
import data from '../brief-data.json';
import whyData from '../why-data.json';
import { Brief } from './Brief';
import { Why } from './Why';
import type { BriefProps, WhyProps } from './types';

const FPS = 30;
const props = data as unknown as BriefProps;

/** The video is exactly as long as its scenes: the voice track when there is one, a reading-pace estimate when not. */
const length: CalculateMetadataFunction<BriefProps> = ({ props: p }) => ({
  durationInFrames: Math.max(FPS, Math.ceil(p.totalSec * FPS)),
});

const whyProps = whyData as unknown as WhyProps;
const whyLength: CalculateMetadataFunction<WhyProps> = ({ props: p }) => ({
  durationInFrames: Math.max(FPS, Math.ceil(p.totalSec * FPS)),
});

export const Root = () => (
  <>
    <Composition id="BriefLandscape" component={Brief} width={1920} height={1080} fps={FPS} durationInFrames={FPS * 55} defaultProps={props} calculateMetadata={length} />
    <Composition id="BriefVertical" component={Brief} width={1080} height={1920} fps={FPS} durationInFrames={FPS * 55} defaultProps={props} calculateMetadata={length} />
    <Composition id="WhyLandscape" component={Why} width={1920} height={1080} fps={FPS} durationInFrames={FPS * 240} defaultProps={whyProps} calculateMetadata={whyLength} />
    <Composition id="WhyVertical" component={Why} width={1080} height={1920} fps={FPS} durationInFrames={FPS * 240} defaultProps={whyProps} calculateMetadata={whyLength} />
  </>
);
