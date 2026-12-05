/** Shared by the zero-network test and its self-test. Comments are stripped first so explanations may mention the banned names. */
export const NETWORK_PATTERNS: [string, RegExp][] = [
  ['fetch()', /\bfetch\s*\(/], ['XMLHttpRequest', /XMLHttpRequest/], ['WebSocket', /\bWebSocket\b/], ['EventSource', /EventSource/], ['sendBeacon', /sendBeacon/],
  ['serviceWorker', /serviceWorker/], ['importScripts', /importScripts/], ['RTCPeerConnection', /\bRTCPeerConnection\b/], ['WebTransport', /\bWebTransport\b/],
  ['iframe', /<iframe/i], ['remote Worker', /\bnew (?:Shared)?Worker\s*\(\s*['"`]https?:/], ['remote import()', /\bimport\s*\(\s*['"`]https?:/],
];
export const stripComments = (t: string) => t.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`])\/\/.*$/gm, '$1');
/** The names of the network APIs found in a piece of source code (empty = none). */
export const findNetworkApis = (code: string): string[] => NETWORK_PATTERNS.filter(([, re]) => re.test(stripComments(code))).map(([name]) => name);
