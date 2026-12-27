import {blasiusstraat} from './blasiusstraat.ts';
import {huidekoperstraat} from './huidekoperstraat.ts';
import {west1920s} from './west-1920s.ts';
import {rows1885} from './rows-1885-1928.ts';
import type {Design} from '../house.ts';

/** Every design, by the street of its first house. */
export const designs: Design[] = [...blasiusstraat, ...huidekoperstraat, ...west1920s, ...rows1885];
