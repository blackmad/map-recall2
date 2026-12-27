import {blasiusstraat} from './blasiusstraat.ts';
import {huidekoperstraat} from './huidekoperstraat.ts';
import type {Design} from '../house.ts';

/** Every design, by the street of its first house. */
export const designs: Design[] = [...blasiusstraat, ...huidekoperstraat];
