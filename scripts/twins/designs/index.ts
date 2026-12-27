import {blasiusstraat} from './blasiusstraat.ts';
import {huidekoperstraat} from './huidekoperstraat.ts';
import {west1920s} from './west-1920s.ts';
import type {Design} from '../house.ts';

/** Every design, by the street of its first house. */
export const designs: Design[] = [...blasiusstraat, ...huidekoperstraat, ...west1920s];
