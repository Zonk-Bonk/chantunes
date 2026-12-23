// ==UserScript==
// @name         ChanTunes
// @namespace    https://github.com/Zonk-Bonk/ChanTunes
// @version      0.5.0
// @description  Userscript that plays the music linked in 4chan threads, with a button in the 4chan-neXT header.
// @icon         data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAxMjggMTI4Ij48ZyB0cmFuc2Zvcm09InRyYW5zbGF0ZSg2NCA2NCkgc2NhbGUoMS44NSkiPjxwYXRoIHRyYW5zZm9ybT0icm90YXRlKDQ1KSIgZmlsbD0iIzNCOUU0NCIgZD0iTTAtMkMtNS04LTE1LTEzLTE1LTIzQy0xNS0zMC0xMS0zNC03LTM0Qy0zLTM0LTEtMzEgMC0yNkMxLTMxIDMtMzQgNy0zNEMxMS0zNCAxNS0zMCAxNS0yM0MxNS0xMyA1LTggMC0yWiIvPjxwYXRoIHRyYW5zZm9ybT0icm90YXRlKDEzNSkiIGZpbGw9IiM1RTM4OUUiIGQ9Ik0wLTJDLTUtOC0xNS0xMy0xNS0yM0MtMTUtMzAtMTEtMzQtNy0zNEMtMy0zNC0xLTMxIDAtMjZDMS0zMSAzLTM0IDctMzRDMTEtMzQgMTUtMzAgMTUtMjNDMTUtMTMgNS04IDAtMloiLz48cGF0aCB0cmFuc2Zvcm09InJvdGF0ZSgyMjUpIiBmaWxsPSIjM0I5RTQ0IiBkPSJNMC0yQy01LTgtMTUtMTMtMTUtMjNDLTE1LTMwLTExLTM0LTctMzRDLTMtMzQtMS0zMSAwLTI2QzEtMzEgMy0zNCA3LTM0QzExLTM0IDE1LTMwIDE1LTIzQzE1LTEzIDUtOCAwLTJaIi8+PHBhdGggdHJhbnNmb3JtPSJyb3RhdGUoMzE1KSIgZmlsbD0iIzVFMzg5RSIgZD0iTTAtMkMtNS04LTE1LTEzLTE1LTIzQy0xNS0zMC0xMS0zNC03LTM0Qy0zLTM0LTEtMzEgMC0yNkMxLTMxIDMtMzQgNy0zNEMxMS0zNCAxNS0zMCAxNS0yM0MxNS0xMyA1LTggMC0yWiIvPjwvZz48ZyBmaWxsPSIjZmZmIiBzdHJva2U9IiMzYjI2NTYiIHN0cm9rZS13aWR0aD0iMTIiIHN0cm9rZS1saW5lam9pbj0icm91bmQiIHBhaW50LW9yZGVyPSJzdHJva2UiPjxwYXRoIGQ9Ik01OCAyMmgxMGMyIDE0IDIyIDE4IDIyIDM3IDAgNy0zIDEzLTcgMTcgMS0xNC02LTIwLTE1LTIzdjMyYzAgOS04IDE1LTE3IDE1LTggMC0xNC00LTE0LTExIDAtOCA4LTE0IDE3LTE0IDEuNSAwIDMgMCA0IC41eiIvPjwvZz48L3N2Zz4K
// @match        https://boards.4chan.org/*/thread/*
// @match        https://www.youtube-nocookie.com/embed/*
// @match        https://vocaroo.com/embed/*
// @grant        GM.getValue
// @grant        GM.setValue
// @grant        GM.xmlHttpRequest
// @connect      www.youtube.com
// @run-at       document-start
// @updateURL    https://raw.githubusercontent.com/Zonk-Bonk/chantunes/main/dist/chantunes.meta.js
// @downloadURL  https://raw.githubusercontent.com/Zonk-Bonk/chantunes/main/dist/chantunes.user.js
// ==/UserScript==
