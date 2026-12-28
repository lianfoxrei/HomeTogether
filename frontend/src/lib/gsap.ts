import gsap from 'gsap';
import { useGSAP } from '@gsap/react';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { Flip } from 'gsap/Flip';
import { Draggable } from 'gsap/Draggable';
import { InertiaPlugin } from 'gsap/InertiaPlugin';

// Register all GSAP plugins once at module level
gsap.registerPlugin(useGSAP, ScrollTrigger, Flip, Draggable, InertiaPlugin);

export { gsap, useGSAP, ScrollTrigger, Flip, Draggable, InertiaPlugin };
