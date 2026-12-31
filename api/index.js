// server.ts
import fs2 from "fs";
import http from "http";
import { Readable } from "stream";
import { EdgeTTS } from "@andresaya/edge-tts";
import express from "express";
import path3 from "path";
import os3 from "os";
import { fileURLToPath } from "url";
import crypto2 from "crypto";
import dotenv from "dotenv";

// src/data/quranCatalog.ts
var RECITERS = [
  {
    id: "luhaidan",
    name: "\u0645\u062D\u0645\u062F \u0627\u0644\u0644\u062D\u064A\u062F\u0627\u0646",
    style: "\u0645\u0631\u062A\u0644 \u2014 \u062A\u0644\u0627\u0648\u0629 \u062E\u0627\u0634\u0639\u0629 \u0645\u0624\u062B\u0631\u0629 (\u062D\u0641\u0635 \u0639\u0646 \u0639\u0627\u0635\u0645)",
    mp3QuranReadId: 107,
    mp3QuranBaseUrl: "https://cdn.mp3quran.net/audio/muhammad-luhaidan/r1/"
  },
  {
    id: "asim-luhaidan",
    name: "\u0639\u0627\u0635\u0645 \u0627\u0644\u0644\u062D\u064A\u062F\u0627\u0646",
    style: "\u0645\u0631\u062A\u0644 \u2014 \u0646\u0628\u0631\u0629 \u0647\u0627\u062F\u0626\u0629 \u0645\u062A\u0642\u0646\u0629",
    mp3QuranReadId: 10922,
    mp3QuranBaseUrl: "https://cdn.mp3quran.net/audio/asim-luhaidan/r1/"
  },
  {
    id: "alafasy",
    name: "\u0645\u0634\u0627\u0631\u064A \u0631\u0627\u0634\u062F \u0627\u0644\u0639\u0641\u0627\u0633\u064A",
    style: "\u0645\u0631\u062A\u0644 \u2014 \u062A\u0644\u0627\u0648\u0629 \u062E\u0627\u0634\u0639\u0629",
    mp3QuranReadId: 123,
    mp3QuranBaseUrl: "https://cdn.mp3quran.net/audio/mishary-alafasy/r1/",
    islamicNetworkEdition: "ar.alafasy",
    everyAyahFolder: "Alafasy_128kbps",
    quranComId: 7
  },
  {
    id: "dosari",
    name: "\u064A\u0627\u0633\u0631 \u0627\u0644\u062F\u0648\u0633\u0631\u064A",
    style: "\u0645\u0631\u062A\u0644 \u2014 \u0625\u0645\u0627\u0645 \u0627\u0644\u0645\u0633\u062C\u062F \u0627\u0644\u062D\u0631\u0627\u0645",
    mp3QuranReadId: 92,
    mp3QuranBaseUrl: "https://cdn.mp3quran.net/audio/yasser-dosari/r1/",
    everyAyahFolder: "Yasser_Ad-Dussary_128kbps",
    quranComId: 11
  },
  {
    id: "qatami",
    name: "\u0646\u0627\u0635\u0631 \u0627\u0644\u0642\u0637\u0627\u0645\u064A",
    style: "\u0645\u0631\u062A\u0644 \u2014 \u0635\u0648\u062A \u0639\u0630\u0628 \u0645\u0624\u062B\u0631",
    mp3QuranReadId: 86,
    mp3QuranBaseUrl: "https://cdn.mp3quran.net/audio/nasser-qatami/r1/",
    everyAyahFolder: "Nasser_Alqatami_128kbps"
  },
  {
    id: "maher",
    name: "\u0645\u0627\u0647\u0631 \u0627\u0644\u0645\u0639\u064A\u0642\u0644\u064A",
    style: "\u0645\u0631\u062A\u0644 \u2014 \u0625\u0645\u0627\u0645 \u0627\u0644\u062D\u0631\u0645 \u0627\u0644\u0645\u0643\u064A",
    mp3QuranReadId: 102,
    mp3QuranBaseUrl: "https://cdn.mp3quran.net/audio/maher-muaiqly/r1/",
    islamicNetworkEdition: "ar.mahermuaiqly",
    everyAyahFolder: "MaherAlMuaiqly128kbps",
    quranComId: 10
  },
  {
    id: "idrees",
    name: "\u0625\u062F\u0631\u064A\u0633 \u0623\u0628\u0643\u0631",
    style: "\u0645\u0631\u062A\u0644 \u2014 \u062A\u0644\u0627\u0648\u0629 \u0645\u0628\u0643\u064A\u0629 \u062E\u0627\u0634\u0639\u0629",
    mp3QuranReadId: 12,
    mp3QuranBaseUrl: "https://cdn.mp3quran.net/audio/idrees-abkar/r1/"
  },
  {
    id: "abdulbasit",
    name: "\u0639\u0628\u062F\u0627\u0644\u0628\u0627\u0633\u0637 \u0639\u0628\u062F\u0627\u0644\u0635\u0645\u062F",
    style: "\u0645\u0631\u062A\u0644 \u2014 \u0645\u062F\u0631\u0633\u0629 \u0643\u0644\u0627\u0633\u064A\u0643\u064A\u0629 \u0623\u0635\u064A\u0644\u0629",
    mp3QuranReadId: 51,
    mp3QuranBaseUrl: "https://cdn.mp3quran.net/audio/abdulbasit-abdulsamad/r1/",
    islamicNetworkEdition: "ar.abdulbasitmurattal",
    everyAyahFolder: "Abdul_Basit_Murattal_192kbps",
    quranComId: 2
  },
  {
    id: "minshawi",
    name: "\u0645\u062D\u0645\u062F \u0635\u062F\u064A\u0642 \u0627\u0644\u0645\u0646\u0634\u0627\u0648\u064A",
    style: "\u0645\u0631\u062A\u0644 \u2014 \u0645\u062F\u0631\u0633\u0629 \u0627\u0644\u062E\u0634\u0648\u0639",
    mp3QuranReadId: 112,
    mp3QuranBaseUrl: "https://cdn.mp3quran.net/audio/muhammad-minshawi/r1/",
    islamicNetworkEdition: "ar.minshawi",
    everyAyahFolder: "Minshawy_Murattal_128kbps",
    quranComId: 9
  },
  {
    id: "husary",
    name: "\u0645\u062D\u0645\u0648\u062F \u062E\u0644\u064A\u0644 \u0627\u0644\u062D\u0635\u0631\u064A",
    style: "\u0645\u0631\u062A\u0644 \u2014 \u0623\u062D\u0643\u0627\u0645 \u062A\u062C\u0648\u064A\u062F \u0645\u062A\u0642\u0646\u0629",
    mp3QuranReadId: 118,
    mp3QuranBaseUrl: "https://cdn.mp3quran.net/audio/mahmoud-husary/r1/",
    islamicNetworkEdition: "ar.husary",
    everyAyahFolder: "Husary_128kbps",
    quranComId: 6
  },
  {
    id: "sudais",
    name: "\u0639\u0628\u062F\u0627\u0644\u0631\u062D\u0645\u0646 \u0627\u0644\u0633\u062F\u064A\u0633",
    style: "\u0645\u0631\u062A\u0644 \u2014 \u0627\u0644\u062D\u0631\u0645 \u0627\u0644\u0645\u0643\u064A",
    mp3QuranReadId: 54,
    mp3QuranBaseUrl: "https://cdn.mp3quran.net/audio/abdulrahman-sudais/r1/",
    islamicNetworkEdition: "ar.abdurrahmaansudais",
    everyAyahFolder: "Abdurrahmaan_As-Sudais_192kbps",
    quranComId: 3
  },
  {
    id: "shuraym",
    name: "\u0633\u0639\u0648\u062F \u0627\u0644\u0634\u0631\u064A\u0645",
    style: "\u0645\u0631\u062A\u0644 \u2014 \u0642\u0631\u0627\u0621\u0629 \u0631\u0635\u064A\u0646\u0629 \u0645\u0624\u062B\u0631\u0629",
    mp3QuranReadId: 31,
    mp3QuranBaseUrl: "https://cdn.mp3quran.net/audio/saud-shuraim/r1/",
    islamicNetworkEdition: "ar.saoodshuraym",
    everyAyahFolder: "Saood_ash-Shuraym_128kbps",
    quranComId: 4
  },
  {
    id: "ayyoub",
    name: "\u0645\u062D\u0645\u062F \u0623\u064A\u0648\u0628",
    style: "\u0645\u0631\u062A\u0644 \u2014 \u062A\u0644\u0627\u0648\u0629 \u0627\u0644\u0645\u062F\u064A\u0646\u0629 \u0627\u0644\u0646\u0628\u0648\u064A\u0629",
    mp3QuranReadId: 109,
    mp3QuranBaseUrl: "https://cdn.mp3quran.net/audio/muhammad-ayyub/r1/",
    everyAyahFolder: "Muhammad_Ayyoub_128kbps",
    quranComId: 8
  },
  {
    id: "ghamdi",
    name: "\u0633\u0639\u062F \u0627\u0644\u063A\u0627\u0645\u062F\u064A",
    style: "\u0645\u0631\u062A\u0644 \u2014 \u0635\u0648\u062A \u0634\u062C\u064A \u0648\u0648\u0627\u0636\u062D",
    mp3QuranReadId: 30,
    mp3QuranBaseUrl: "https://cdn.mp3quran.net/audio/saad-ghamdi/r1/",
    everyAyahFolder: "Ghamadi_40kbps"
  },
  {
    id: "ajamy",
    name: "\u0623\u062D\u0645\u062F \u0628\u0646 \u0639\u0644\u064A \u0627\u0644\u0639\u062C\u0645\u064A",
    style: "\u0645\u0631\u062A\u0644 \u2014 \u0642\u0631\u0627\u0621\u0629 \u0645\u0624\u062B\u0631\u0629 \u062E\u0627\u0634\u0639\u0629",
    mp3QuranReadId: 5,
    mp3QuranBaseUrl: "https://cdn.mp3quran.net/audio/ahmad-ajmi/r1/",
    everyAyahFolder: "ahmed_ibn_ali_al_ajamy_128kbps"
  },
  {
    id: "abbad",
    name: "\u0641\u0627\u0631\u0633 \u0639\u0628\u0627\u062F",
    style: "\u0645\u0631\u062A\u0644 \u2014 \u0646\u0628\u0631\u0629 \u064A\u0645\u0646\u064A\u0629 \u0639\u0630\u0628\u0629",
    mp3QuranReadId: 81,
    mp3QuranBaseUrl: "https://cdn.mp3quran.net/audio/fares-abbad/r1/",
    everyAyahFolder: "Fares_Abbad_64kbps"
  },
  {
    id: "rifai",
    name: "\u0647\u0627\u0646\u064A \u0627\u0644\u0631\u0641\u0627\u0639\u064A",
    style: "\u0645\u0631\u062A\u0644 \u2014 \u0635\u0648\u062A \u062E\u0627\u0634\u0639 \u0648\u0645\u0624\u062B\u0631",
    mp3QuranReadId: 89,
    mp3QuranBaseUrl: "https://cdn.mp3quran.net/audio/hani-rifai/r1/",
    everyAyahFolder: "Hani_Rifai_192kbps"
  },
  {
    id: "hudhaify",
    name: "\u0639\u0644\u064A \u0628\u0646 \u0639\u0628\u062F\u0627\u0644\u0631\u062D\u0645\u0646 \u0627\u0644\u062D\u0630\u064A\u0641\u064A",
    style: "\u0645\u0631\u062A\u0644 \u2014 \u0627\u0644\u0645\u0633\u062C\u062F \u0627\u0644\u0646\u0628\u0648\u064A \u0627\u0644\u0634\u0631\u064A\u0641",
    mp3QuranReadId: 74,
    mp3QuranBaseUrl: "https://cdn.mp3quran.net/audio/ali-hudhaifi/r1/",
    everyAyahFolder: "Hudhaify_128kbps"
  },
  {
    id: "juhany",
    name: "\u0639\u0628\u062F\u0627\u0644\u0644\u0647 \u0639\u0648\u0627\u062F \u0627\u0644\u062C\u0647\u0646\u064A",
    style: "\u0645\u0631\u062A\u0644 \u2014 \u0625\u0645\u0627\u0645 \u0627\u0644\u0645\u0633\u062C\u062F \u0627\u0644\u062D\u0631\u0627\u0645",
    mp3QuranReadId: 62,
    mp3QuranBaseUrl: "https://cdn.mp3quran.net/audio/abdullah-juhani/r1/",
    everyAyahFolder: "Abdullaah_3awwaad_Al-Juhaynee_128kbps"
  },
  {
    id: "shatri",
    name: "\u0623\u0628\u0648 \u0628\u0643\u0631 \u0627\u0644\u0634\u0627\u0637\u0631\u064A",
    style: "\u0645\u0631\u062A\u0644 \u2014 \u0623\u062F\u0627\u0621 \u0645\u062A\u0642\u0646 \u0639\u0630\u0628",
    mp3QuranReadId: 4,
    mp3QuranBaseUrl: "https://cdn.mp3quran.net/audio/abubakr-shatri/r1/",
    everyAyahFolder: "Abu_Bakr_Ash-Shaatree_128kbps"
  },
  {
    id: "budair",
    name: "\u0635\u0644\u0627\u062D \u0627\u0644\u0628\u062F\u064A\u0631",
    style: "\u0645\u0631\u062A\u0644 \u2014 \u0627\u0644\u0645\u0633\u062C\u062F \u0627\u0644\u0646\u0628\u0648\u064A \u0627\u0644\u0634\u0631\u064A\u0641",
    mp3QuranReadId: 43,
    mp3QuranBaseUrl: "https://cdn.mp3quran.net/audio/salah-budair/r1/",
    everyAyahFolder: "Salah_Al_Budair_128kbps"
  },
  {
    id: "jibreel",
    name: "\u0645\u062D\u0645\u062F \u062C\u0628\u0631\u064A\u0644",
    style: "\u0645\u0631\u062A\u0644 \u2014 \u0646\u0628\u0631\u0629 \u0645\u0635\u0631\u064A\u0629 \u062E\u0627\u0634\u0639\u0629",
    mp3QuranReadId: 111,
    mp3QuranBaseUrl: "https://cdn.mp3quran.net/audio/muhammad-jibreel/r1/",
    everyAyahFolder: "Muhammad_Jibreel_128kbps"
  },
  {
    id: "tablawi",
    name: "\u0645\u062D\u0645\u062F \u0645\u062D\u0645\u0648\u062F \u0627\u0644\u0637\u0628\u0644\u0627\u0648\u064A",
    style: "\u0645\u0631\u062A\u0644 \u2014 \u0646\u0628\u0631\u0629 \u0645\u0635\u0631\u064A\u0629 \u0623\u0635\u064A\u0644\u0629",
    mp3QuranReadId: 106,
    mp3QuranBaseUrl: "https://cdn.mp3quran.net/audio/muhammad-tablawi/r1/"
  },
  {
    id: "salama",
    name: "\u064A\u0627\u0633\u0631 \u0633\u0644\u0627\u0645\u0629",
    style: "\u0645\u0631\u062A\u0644 \u2014 \u0642\u0631\u0627\u0621\u0629 \u0647\u0627\u062F\u0626\u0629 \u0645\u062A\u0642\u0646\u0629",
    mp3QuranReadId: 152,
    mp3QuranBaseUrl: "https://cdn.mp3quran.net/audio/yasser-salama/r1/"
  }
];
function buildMp3QuranSurahUrl(baseUrl, surahNumber) {
  const s = String(surahNumber).padStart(3, "0");
  const normalized = baseUrl.endsWith("/") ? baseUrl : `${baseUrl}/`;
  return `${normalized}${s}.mp3`;
}
var SURAHS_CATALOG = [
  { number: 1, name: "\u0633\u0648\u0631\u0629 \u0627\u0644\u0641\u0627\u062A\u062D\u0629", englishName: "Al-Fatihah", numberOfAyahs: 7, revelationType: "Meccan" },
  { number: 2, name: "\u0633\u0648\u0631\u0629 \u0627\u0644\u0628\u0642\u0631\u0629", englishName: "Al-Baqarah", numberOfAyahs: 286, revelationType: "Medinan" },
  { number: 3, name: "\u0633\u0648\u0631\u0629 \u0622\u0644 \u0639\u0645\u0631\u0627\u0646", englishName: "Ali Imran", numberOfAyahs: 200, revelationType: "Medinan" },
  { number: 4, name: "\u0633\u0648\u0631\u0629 \u0627\u0644\u0646\u0633\u0627\u0621", englishName: "An-Nisa", numberOfAyahs: 176, revelationType: "Medinan" },
  { number: 5, name: "\u0633\u0648\u0631\u0629 \u0627\u0644\u0645\u0627\u0626\u062F\u0629", englishName: "Al-Maidah", numberOfAyahs: 120, revelationType: "Medinan" },
  { number: 6, name: "\u0633\u0648\u0631\u0629 \u0627\u0644\u0623\u0646\u0639\u0627\u0645", englishName: "Al-Anam", numberOfAyahs: 165, revelationType: "Meccan" },
  { number: 7, name: "\u0633\u0648\u0631\u0629 \u0627\u0644\u0623\u0639\u0631\u0627\u0641", englishName: "Al-Araf", numberOfAyahs: 206, revelationType: "Meccan" },
  { number: 8, name: "\u0633\u0648\u0631\u0629 \u0627\u0644\u0623\u0646\u0641\u0627\u0644", englishName: "Al-Anfal", numberOfAyahs: 75, revelationType: "Medinan" },
  { number: 9, name: "\u0633\u0648\u0631\u0629 \u0627\u0644\u062A\u0648\u0628\u0629", englishName: "At-Tawbah", numberOfAyahs: 129, revelationType: "Medinan" },
  { number: 10, name: "\u0633\u0648\u0631\u0629 \u064A\u0648\u0646\u0633", englishName: "Yunus", numberOfAyahs: 109, revelationType: "Meccan" },
  { number: 11, name: "\u0633\u0648\u0631\u0629 \u0647\u0648\u062F", englishName: "Hud", numberOfAyahs: 123, revelationType: "Meccan" },
  { number: 12, name: "\u0633\u0648\u0631\u0629 \u064A\u0648\u0633\u0641", englishName: "Yusuf", numberOfAyahs: 111, revelationType: "Meccan" },
  { number: 13, name: "\u0633\u0648\u0631\u0629 \u0627\u0644\u0631\u0639\u062F", englishName: "Ar-Rad", numberOfAyahs: 43, revelationType: "Medinan" },
  { number: 14, name: "\u0633\u0648\u0631\u0629 \u0625\u0628\u0631\u0627\u0647\u064A\u0645", englishName: "Ibrahim", numberOfAyahs: 52, revelationType: "Meccan" },
  { number: 15, name: "\u0633\u0648\u0631\u0629 \u0627\u0644\u062D\u062C\u0631", englishName: "Al-Hijr", numberOfAyahs: 99, revelationType: "Meccan" },
  { number: 16, name: "\u0633\u0648\u0631\u0629 \u0627\u0644\u0646\u062D\u0644", englishName: "An-Nahl", numberOfAyahs: 128, revelationType: "Meccan" },
  { number: 17, name: "\u0633\u0648\u0631\u0629 \u0627\u0644\u0625\u0633\u0631\u0627\u0621", englishName: "Al-Isra", numberOfAyahs: 111, revelationType: "Meccan" },
  { number: 18, name: "\u0633\u0648\u0631\u0629 \u0627\u0644\u0643\u0647\u0641", englishName: "Al-Kahf", numberOfAyahs: 110, revelationType: "Meccan" },
  { number: 19, name: "\u0633\u0648\u0631\u0629 \u0645\u0631\u064A\u0645", englishName: "Maryam", numberOfAyahs: 98, revelationType: "Meccan" },
  { number: 20, name: "\u0633\u0648\u0631\u0629 \u0637\u0647", englishName: "Ta-Ha", numberOfAyahs: 135, revelationType: "Meccan" },
  { number: 21, name: "\u0633\u0648\u0631\u0629 \u0627\u0644\u0623\u0646\u0628\u064A\u0627\u0621", englishName: "Al-Anbya", numberOfAyahs: 112, revelationType: "Meccan" },
  { number: 22, name: "\u0633\u0648\u0631\u0629 \u0627\u0644\u062D\u062C", englishName: "Al-Hajj", numberOfAyahs: 78, revelationType: "Medinan" },
  { number: 23, name: "\u0633\u0648\u0631\u0629 \u0627\u0644\u0645\u0624\u0645\u0646\u0648\u0646", englishName: "Al-Muminun", numberOfAyahs: 118, revelationType: "Meccan" },
  { number: 24, name: "\u0633\u0648\u0631\u0629 \u0627\u0644\u0646\u0648\u0631", englishName: "An-Nur", numberOfAyahs: 64, revelationType: "Medinan" },
  { number: 25, name: "\u0633\u0648\u0631\u0629 \u0627\u0644\u0641\u0631\u0642\u0627\u0646", englishName: "Al-Furqan", numberOfAyahs: 77, revelationType: "Meccan" },
  { number: 26, name: "\u0633\u0648\u0631\u0629 \u0627\u0644\u0634\u0639\u0631\u0627\u0621", englishName: "Ash-Shuara", numberOfAyahs: 227, revelationType: "Meccan" },
  { number: 27, name: "\u0633\u0648\u0631\u0629 \u0627\u0644\u0646\u0645\u0644", englishName: "An-Naml", numberOfAyahs: 93, revelationType: "Meccan" },
  { number: 28, name: "\u0633\u0648\u0631\u0629 \u0627\u0644\u0642\u0635\u0635", englishName: "Al-Qasas", numberOfAyahs: 88, revelationType: "Meccan" },
  { number: 29, name: "\u0633\u0648\u0631\u0629 \u0627\u0644\u0639\u0646\u0643\u0628\u0648\u062A", englishName: "Al-Ankabut", numberOfAyahs: 69, revelationType: "Meccan" },
  { number: 30, name: "\u0633\u0648\u0631\u0629 \u0627\u0644\u0631\u0648\u0645", englishName: "Ar-Rum", numberOfAyahs: 60, revelationType: "Meccan" },
  { number: 31, name: "\u0633\u0648\u0631\u0629 \u0644\u0642\u0645\u0627\u0646", englishName: "Luqman", numberOfAyahs: 34, revelationType: "Meccan" },
  { number: 32, name: "\u0633\u0648\u0631\u0629 \u0627\u0644\u0633\u062C\u062F\u0629", englishName: "As-Sajdah", numberOfAyahs: 30, revelationType: "Meccan" },
  { number: 33, name: "\u0633\u0648\u0631\u0629 \u0627\u0644\u0623\u062D\u0632\u0627\u0628", englishName: "Al-Ahzab", numberOfAyahs: 73, revelationType: "Medinan" },
  { number: 34, name: "\u0633\u0648\u0631\u0629 \u0633\u0628\u0623", englishName: "Saba", numberOfAyahs: 54, revelationType: "Meccan" },
  { number: 35, name: "\u0633\u0648\u0631\u0629 \u0641\u0627\u0637\u0631", englishName: "Fatir", numberOfAyahs: 45, revelationType: "Meccan" },
  { number: 36, name: "\u0633\u0648\u0631\u0629 \u064A\u0633", englishName: "Ya-Sin", numberOfAyahs: 83, revelationType: "Meccan" },
  { number: 37, name: "\u0633\u0648\u0631\u0629 \u0627\u0644\u0635\u0627\u0641\u0627\u062A", englishName: "As-Saffat", numberOfAyahs: 182, revelationType: "Meccan" },
  { number: 38, name: "\u0633\u0648\u0631\u0629 \u0635", englishName: "Sad", numberOfAyahs: 88, revelationType: "Meccan" },
  { number: 39, name: "\u0633\u0648\u0631\u0629 \u0627\u0644\u0632\u0645\u0631", englishName: "Az-Zumar", numberOfAyahs: 75, revelationType: "Meccan" },
  { number: 40, name: "\u0633\u0648\u0631\u0629 \u063A\u0627\u0641\u0631", englishName: "Ghafir", numberOfAyahs: 85, revelationType: "Meccan" },
  { number: 41, name: "\u0633\u0648\u0631\u0629 \u0641\u0635\u0644\u062A", englishName: "Fussilat", numberOfAyahs: 54, revelationType: "Meccan" },
  { number: 42, name: "\u0633\u0648\u0631\u0629 \u0627\u0644\u0634\u0648\u0631\u0649", englishName: "Ash-Shuraa", numberOfAyahs: 53, revelationType: "Meccan" },
  { number: 43, name: "\u0633\u0648\u0631\u0629 \u0627\u0644\u0632\u062E\u0631\u0641", englishName: "Az-Zukhruf", numberOfAyahs: 89, revelationType: "Meccan" },
  { number: 44, name: "\u0633\u0648\u0631\u0629 \u0627\u0644\u062F\u062E\u0627\u0646", englishName: "Ad-Dukhan", numberOfAyahs: 59, revelationType: "Meccan" },
  { number: 45, name: "\u0633\u0648\u0631\u0629 \u0627\u0644\u062C\u0627\u062B\u064A\u0629", englishName: "Al-Jathiyah", numberOfAyahs: 37, revelationType: "Meccan" },
  { number: 46, name: "\u0633\u0648\u0631\u0629 \u0627\u0644\u0623\u062D\u0642\u0627\u0641", englishName: "Al-Ahqaf", numberOfAyahs: 35, revelationType: "Meccan" },
  { number: 47, name: "\u0633\u0648\u0631\u0629 \u0645\u062D\u0645\u062F", englishName: "Muhammad", numberOfAyahs: 38, revelationType: "Medinan" },
  { number: 48, name: "\u0633\u0648\u0631\u0629 \u0627\u0644\u0641\u062A\u062D", englishName: "Al-Fath", numberOfAyahs: 29, revelationType: "Medinan" },
  { number: 49, name: "\u0633\u0648\u0631\u0629 \u0627\u0644\u062D\u062C\u0631\u0627\u062A", englishName: "Al-Hujurat", numberOfAyahs: 18, revelationType: "Medinan" },
  { number: 50, name: "\u0633\u0648\u0631\u0629 \u0642", englishName: "Qaf", numberOfAyahs: 45, revelationType: "Meccan" },
  { number: 51, name: "\u0633\u0648\u0631\u0629 \u0627\u0644\u0630\u0627\u0631\u064A\u0627\u062A", englishName: "Adh-Dhariyat", numberOfAyahs: 60, revelationType: "Meccan" },
  { number: 52, name: "\u0633\u0648\u0631\u0629 \u0627\u0644\u0637\u0648\u0631", englishName: "At-Tur", numberOfAyahs: 49, revelationType: "Meccan" },
  { number: 53, name: "\u0633\u0648\u0631\u0629 \u0627\u0644\u0646\u062C\u0645", englishName: "An-Najm", numberOfAyahs: 62, revelationType: "Meccan" },
  { number: 54, name: "\u0633\u0648\u0631\u0629 \u0627\u0644\u0642\u0645\u0631", englishName: "Al-Qamar", numberOfAyahs: 55, revelationType: "Meccan" },
  { number: 55, name: "\u0633\u0648\u0631\u0629 \u0627\u0644\u0631\u062D\u0645\u0646", englishName: "Ar-Rahman", numberOfAyahs: 78, revelationType: "Medinan" },
  { number: 56, name: "\u0633\u0648\u0631\u0629 \u0627\u0644\u0648\u0627\u0642\u0639\u0629", englishName: "Al-Waqiah", numberOfAyahs: 96, revelationType: "Meccan" },
  { number: 57, name: "\u0633\u0648\u0631\u0629 \u0627\u0644\u062D\u062F\u064A\u062F", englishName: "Al-Hadid", numberOfAyahs: 29, revelationType: "Medinan" },
  { number: 58, name: "\u0633\u0648\u0631\u0629 \u0627\u0644\u0645\u062C\u0627\u062F\u0644\u0629", englishName: "Al-Mujadila", numberOfAyahs: 22, revelationType: "Medinan" },
  { number: 59, name: "\u0633\u0648\u0631\u0629 \u0627\u0644\u062D\u0634\u0631", englishName: "Al-Hashr", numberOfAyahs: 24, revelationType: "Medinan" },
  { number: 60, name: "\u0633\u0648\u0631\u0629 \u0627\u0644\u0645\u0645\u062A\u062D\u0646\u0629", englishName: "Al-Mumtahanah", numberOfAyahs: 13, revelationType: "Medinan" },
  { number: 61, name: "\u0633\u0648\u0631\u0629 \u0627\u0644\u0635\u0641", englishName: "As-Saf", numberOfAyahs: 14, revelationType: "Medinan" },
  { number: 62, name: "\u0633\u0648\u0631\u0629 \u0627\u0644\u062C\u0645\u0639\u0629", englishName: "Al-Jumuah", numberOfAyahs: 11, revelationType: "Medinan" },
  { number: 63, name: "\u0633\u0648\u0631\u0629 \u0627\u0644\u0645\u0646\u0627\u0641\u0642\u0648\u0646", englishName: "Al-Munafiqun", numberOfAyahs: 11, revelationType: "Medinan" },
  { number: 64, name: "\u0633\u0648\u0631\u0629 \u0627\u0644\u062A\u063A\u0627\u0628\u0646", englishName: "At-Taghabun", numberOfAyahs: 18, revelationType: "Medinan" },
  { number: 65, name: "\u0633\u0648\u0631\u0629 \u0627\u0644\u0637\u0644\u0627\u0642", englishName: "At-Talaq", numberOfAyahs: 12, revelationType: "Medinan" },
  { number: 66, name: "\u0633\u0648\u0631\u0629 \u0627\u0644\u062A\u062D\u0631\u064A\u0645", englishName: "At-Tahrim", numberOfAyahs: 12, revelationType: "Medinan" },
  { number: 67, name: "\u0633\u0648\u0631\u0629 \u0627\u0644\u0645\u0644\u0643", englishName: "Al-Mulk", numberOfAyahs: 30, revelationType: "Meccan" },
  { number: 68, name: "\u0633\u0648\u0631\u0629 \u0627\u0644\u0642\u0644\u0645", englishName: "Al-Qalam", numberOfAyahs: 52, revelationType: "Meccan" },
  { number: 69, name: "\u0633\u0648\u0631\u0629 \u0627\u0644\u062D\u0627\u0642\u0629", englishName: "Al-Haqqah", numberOfAyahs: 52, revelationType: "Meccan" },
  { number: 70, name: "\u0633\u0648\u0631\u0629 \u0627\u0644\u0645\u0639\u0627\u0631\u062C", englishName: "Al-Maarij", numberOfAyahs: 44, revelationType: "Meccan" },
  { number: 71, name: "\u0633\u0648\u0631\u0629 \u0646\u0648\u062D", englishName: "Nuh", numberOfAyahs: 28, revelationType: "Meccan" },
  { number: 72, name: "\u0633\u0648\u0631\u0629 \u0627\u0644\u062C\u0646", englishName: "Al-Jinn", numberOfAyahs: 28, revelationType: "Meccan" },
  { number: 73, name: "\u0633\u0648\u0631\u0629 \u0627\u0644\u0645\u0632\u0645\u0644", englishName: "Al-Muzzammil", numberOfAyahs: 20, revelationType: "Meccan" },
  { number: 74, name: "\u0633\u0648\u0631\u0629 \u0627\u0644\u0645\u062F\u062B\u0631", englishName: "Al-Muddaththir", numberOfAyahs: 56, revelationType: "Meccan" },
  { number: 75, name: "\u0633\u0648\u0631\u0629 \u0627\u0644\u0642\u064A\u0627\u0645\u0629", englishName: "Al-Qiyamah", numberOfAyahs: 40, revelationType: "Meccan" },
  { number: 76, name: "\u0633\u0648\u0631\u0629 \u0627\u0644\u0625\u0646\u0633\u0627\u0646", englishName: "Al-Insan", numberOfAyahs: 31, revelationType: "Medinan" },
  { number: 77, name: "\u0633\u0648\u0631\u0629 \u0627\u0644\u0645\u0631\u0633\u0644\u0627\u062A", englishName: "Al-Mursalat", numberOfAyahs: 50, revelationType: "Meccan" },
  { number: 78, name: "\u0633\u0648\u0631\u0629 \u0627\u0644\u0646\u0628\u0623", englishName: "An-Naba", numberOfAyahs: 40, revelationType: "Meccan" },
  { number: 79, name: "\u0633\u0648\u0631\u0629 \u0627\u0644\u0646\u0627\u0632\u0639\u0627\u062A", englishName: "An-Naziat", numberOfAyahs: 46, revelationType: "Meccan" },
  { number: 80, name: "\u0633\u0648\u0631\u0629 \u0639\u0628\u0633", englishName: "Abasa", numberOfAyahs: 42, revelationType: "Meccan" },
  { number: 81, name: "\u0633\u0648\u0631\u0629 \u0627\u0644\u062A\u0643\u0648\u064A\u0631", englishName: "At-Takwir", numberOfAyahs: 29, revelationType: "Meccan" },
  { number: 82, name: "\u0633\u0648\u0631\u0629 \u0627\u0644\u0627\u0646\u0641\u0637\u0627\u0631", englishName: "Al-Infitar", numberOfAyahs: 19, revelationType: "Meccan" },
  { number: 83, name: "\u0633\u0648\u0631\u0629 \u0627\u0644\u0645\u0637\u0641\u0641\u064A\u0646", englishName: "Al-Mutaffifin", numberOfAyahs: 36, revelationType: "Meccan" },
  { number: 84, name: "\u0633\u0648\u0631\u0629 \u0627\u0644\u0627\u0646\u0634\u0642\u0627\u0642", englishName: "Al-Inshiqaq", numberOfAyahs: 25, revelationType: "Meccan" },
  { number: 85, name: "\u0633\u0648\u0631\u0629 \u0627\u0644\u0628\u0631\u0648\u062C", englishName: "Al-Buruj", numberOfAyahs: 22, revelationType: "Meccan" },
  { number: 86, name: "\u0633\u0648\u0631\u0629 \u0627\u0644\u0637\u0627\u0631\u0642", englishName: "At-Tariq", numberOfAyahs: 17, revelationType: "Meccan" },
  { number: 87, name: "\u0633\u0648\u0631\u0629 \u0627\u0644\u0623\u0639\u0644\u0649", englishName: "Al-Ala", numberOfAyahs: 19, revelationType: "Meccan" },
  { number: 88, name: "\u0633\u0648\u0631\u0629 \u0627\u0644\u063A\u0627\u0634\u064A\u0629", englishName: "Al-Ghashiyah", numberOfAyahs: 26, revelationType: "Meccan" },
  { number: 89, name: "\u0633\u0648\u0631\u0629 \u0627\u0644\u0641\u062C\u0631", englishName: "Al-Fajr", numberOfAyahs: 30, revelationType: "Meccan" },
  { number: 90, name: "\u0633\u0648\u0631\u0629 \u0627\u0644\u0628\u0644\u062F", englishName: "Al-Balad", numberOfAyahs: 20, revelationType: "Meccan" },
  { number: 91, name: "\u0633\u0648\u0631\u0629 \u0627\u0644\u0634\u0645\u0633", englishName: "Ash-Shams", numberOfAyahs: 15, revelationType: "Meccan" },
  { number: 92, name: "\u0633\u0648\u0631\u0629 \u0627\u0644\u0644\u064A\u0644", englishName: "Al-Layl", numberOfAyahs: 21, revelationType: "Meccan" },
  { number: 93, name: "\u0633\u0648\u0631\u0629 \u0627\u0644\u0636\u062D\u0649", englishName: "Ad-Duhaa", numberOfAyahs: 11, revelationType: "Meccan" },
  { number: 94, name: "\u0633\u0648\u0631\u0629 \u0627\u0644\u0634\u0631\u062D", englishName: "Ash-Sharh", numberOfAyahs: 8, revelationType: "Meccan" },
  { number: 95, name: "\u0633\u0648\u0631\u0629 \u0627\u0644\u062A\u064A\u0646", englishName: "At-Tin", numberOfAyahs: 8, revelationType: "Meccan" },
  { number: 96, name: "\u0633\u0648\u0631\u0629 \u0627\u0644\u0639\u0644\u0642", englishName: "Al-Alaq", numberOfAyahs: 19, revelationType: "Meccan" },
  { number: 97, name: "\u0633\u0648\u0631\u0629 \u0627\u0644\u0642\u062F\u0631", englishName: "Al-Qadr", numberOfAyahs: 5, revelationType: "Meccan" },
  { number: 98, name: "\u0633\u0648\u0631\u0629 \u0627\u0644\u0628\u064A\u0646\u0629", englishName: "Al-Bayyinah", numberOfAyahs: 8, revelationType: "Medinan" },
  { number: 99, name: "\u0633\u0648\u0631\u0629 \u0627\u0644\u0632\u0644\u0632\u0644\u0629", englishName: "Az-Zalzalah", numberOfAyahs: 8, revelationType: "Medinan" },
  { number: 100, name: "\u0633\u0648\u0631\u0629 \u0627\u0644\u0639\u0627\u062F\u064A\u0627\u062A", englishName: "Al-Adiyat", numberOfAyahs: 11, revelationType: "Meccan" },
  { number: 101, name: "\u0633\u0648\u0631\u0629 \u0627\u0644\u0642\u0627\u0631\u0639\u0629", englishName: "Al-Qariah", numberOfAyahs: 11, revelationType: "Meccan" },
  { number: 102, name: "\u0633\u0648\u0631\u0629 \u0627\u0644\u062A\u0643\u0627\u062B\u0631", englishName: "At-Takathur", numberOfAyahs: 8, revelationType: "Meccan" },
  { number: 103, name: "\u0633\u0648\u0631\u0629 \u0627\u0644\u0639\u0635\u0631", englishName: "Al-Asr", numberOfAyahs: 3, revelationType: "Meccan" },
  { number: 104, name: "\u0633\u0648\u0631\u0629 \u0627\u0644\u0647\u0645\u0632\u0629", englishName: "Al-Humazah", numberOfAyahs: 9, revelationType: "Meccan" },
  { number: 105, name: "\u0633\u0648\u0631\u0629 \u0627\u0644\u0641\u064A\u0644", englishName: "Al-Fil", numberOfAyahs: 5, revelationType: "Meccan" },
  { number: 106, name: "\u0633\u0648\u0631\u0629 \u0642\u0631\u064A\u0634", englishName: "Quraysh", numberOfAyahs: 4, revelationType: "Meccan" },
  { number: 107, name: "\u0633\u0648\u0631\u0629 \u0627\u0644\u0645\u0627\u0639\u0648\u0646", englishName: "Al-Maun", numberOfAyahs: 7, revelationType: "Meccan" },
  { number: 108, name: "\u0633\u0648\u0631\u0629 \u0627\u0644\u0643\u0648\u062B\u0631", englishName: "Al-Kawthar", numberOfAyahs: 3, revelationType: "Meccan" },
  { number: 109, name: "\u0633\u0648\u0631\u0629 \u0627\u0644\u0643\u0627\u0641\u0631\u0648\u0646", englishName: "Al-Kafirun", numberOfAyahs: 6, revelationType: "Meccan" },
  { number: 110, name: "\u0633\u0648\u0631\u0629 \u0627\u0644\u0646\u0635\u0631", englishName: "An-Nasr", numberOfAyahs: 3, revelationType: "Medinan" },
  { number: 111, name: "\u0633\u0648\u0631\u0629 \u0627\u0644\u0645\u0633\u062F", englishName: "Al-Masad", numberOfAyahs: 5, revelationType: "Meccan" },
  { number: 112, name: "\u0633\u0648\u0631\u0629 \u0627\u0644\u0625\u062E\u0644\u0627\u0635", englishName: "Al-Ikhlas", numberOfAyahs: 4, revelationType: "Meccan" },
  { number: 113, name: "\u0633\u0648\u0631\u0629 \u0627\u0644\u0641\u0644\u0642", englishName: "Al-Falaq", numberOfAyahs: 5, revelationType: "Meccan" },
  { number: 114, name: "\u0633\u0648\u0631\u0629 \u0627\u0644\u0646\u0627\u0633", englishName: "An-Nas", numberOfAyahs: 6, revelationType: "Meccan" }
];
var FALLBACK_FATIHA_VERSES = [
  {
    number: 1,
    numberInSurah: 1,
    surahNumber: 1,
    surahName: "\u0633\u0648\u0631\u0629 \u0627\u0644\u0641\u0627\u062A\u062D\u0629",
    text: "\u0628\u0650\u0633\u0652\u0645\u0650 \u0671\u0644\u0644\u064E\u0651\u0647\u0650 \u0671\u0644\u0631\u064E\u0651\u062D\u0652\u0645\u064E\u0640\u0670\u0646\u0650 \u0671\u0644\u0631\u064E\u0651\u062D\u0650\u064A\u0645\u0650",
    translation: "In the name of Allah, the Entirely Merciful, the Especially Merciful.",
    durationMs: 5200
  },
  {
    number: 2,
    numberInSurah: 2,
    surahNumber: 1,
    surahName: "\u0633\u0648\u0631\u0629 \u0627\u0644\u0641\u0627\u062A\u062D\u0629",
    text: "\u0671\u0644\u0652\u062D\u064E\u0645\u0652\u062F\u064F \u0644\u0650\u0644\u064E\u0651\u0647\u0650 \u0631\u064E\u0628\u0650\u0651 \u0671\u0644\u0652\u0639\u064E\u0640\u0670\u0644\u064E\u0645\u0650\u064A\u0646\u064E",
    translation: "[All] praise is [due] to Allah, Lord of the worlds -",
    durationMs: 4800
  },
  {
    number: 3,
    numberInSurah: 3,
    surahNumber: 1,
    surahName: "\u0633\u0648\u0631\u0629 \u0627\u0644\u0641\u0627\u062A\u062D\u0629",
    text: "\u0671\u0644\u0631\u064E\u0651\u062D\u0652\u0645\u064E\u0640\u0670\u0646\u0650 \u0671\u0644\u0631\u064E\u0651\u062D\u0650\u064A\u0645\u0650",
    translation: "The Entirely Merciful, the Especially Merciful,",
    durationMs: 3900
  },
  {
    number: 4,
    numberInSurah: 4,
    surahNumber: 1,
    surahName: "\u0633\u0648\u0631\u0629 \u0627\u0644\u0641\u0627\u062A\u062D\u0629",
    text: "\u0645\u064E\u0640\u0670\u0644\u0650\u0643\u0650 \u064A\u064E\u0648\u0652\u0645\u0650 \u0671\u0644\u062F\u0650\u0651\u064A\u0646\u0650",
    translation: "Sovereign of the Day of Recompense.",
    durationMs: 4100
  },
  {
    number: 5,
    numberInSurah: 5,
    surahNumber: 1,
    surahName: "\u0633\u0648\u0631\u0629 \u0627\u0644\u0641\u0627\u062A\u062D\u0629",
    text: "\u0625\u0650\u064A\u064E\u0651\u0627\u0643\u064E \u0646\u064E\u0639\u0652\u0628\u064F\u062F\u064F \u0648\u064E\u0625\u0650\u064A\u064E\u0651\u0627\u0643\u064E \u0646\u064E\u0633\u0652\u062A\u064E\u0639\u0650\u064A\u0646\u064F",
    translation: "It is You we worship and You we ask for help.",
    durationMs: 5400
  },
  {
    number: 6,
    numberInSurah: 6,
    surahNumber: 1,
    surahName: "\u0633\u0648\u0631\u0629 \u0627\u0644\u0641\u0627\u062A\u062D\u0629",
    text: "\u0671\u0647\u0652\u062F\u0650\u0646\u064E\u0627 \u0671\u0644\u0635\u0650\u0651\u0631\u064E\u0670\u0637\u064E \u0671\u0644\u0652\u0645\u064F\u0633\u0652\u062A\u064E\u0642\u0650\u064A\u0645\u064E",
    translation: "Guide us to the straight path -",
    durationMs: 4600
  },
  {
    number: 7,
    numberInSurah: 7,
    surahNumber: 1,
    surahName: "\u0633\u0648\u0631\u0629 \u0627\u0644\u0641\u0627\u062A\u062D\u0629",
    text: "\u0635\u0650\u0631\u064E\u0670\u0637\u064E \u0671\u0644\u064E\u0651\u0630\u0650\u064A\u0646\u064E \u0623\u064E\u0646\u0652\u0639\u064E\u0645\u0652\u062A\u064E \u0639\u064E\u0644\u064E\u064A\u0652\u0647\u0650\u0645\u0652 \u063A\u064E\u064A\u0652\u0631\u0650 \u0671\u0644\u0652\u0645\u064E\u063A\u0652\u0636\u064F\u0648\u0628\u0650 \u0639\u064E\u0644\u064E\u064A\u0652\u0647\u0650\u0645\u0652 \u0648\u064E\u0644\u064E\u0627 \u0671\u0644\u0636\u064E\u0651\u0622\u0644\u0650\u0651\u064A\u0646\u064E",
    translation: "The path of those upon whom You have bestowed favor, not of those who have evoked [Your] anger or of those who are astray.",
    durationMs: 11200
  }
];
function buildEveryAyahUrl(folder, surahNumber, ayahNumber) {
  const s = String(surahNumber).padStart(3, "0");
  const a = String(ayahNumber).padStart(3, "0");
  return `https://everyayah.com/data/${folder}/${s}${a}.mp3`;
}

// src/data/hadithCatalog.ts
var CURATED_HADITHS = [
  {
    id: "nawawi-1",
    bookId: "nawawi40",
    bookName: "\u0627\u0644\u0623\u0631\u0628\u0639\u0648\u0646 \u0627\u0644\u0646\u0648\u0648\u064A\u0629",
    number: "1",
    title: "\u0625\u0646\u0645\u0627 \u0627\u0644\u0623\u0639\u0645\u0627\u0644 \u0628\u0627\u0644\u0646\u064A\u0627\u062A",
    text: "\u0639\u064E\u0646\u0652 \u0623\u064E\u0645\u0650\u064A\u0631\u0650 \u0627\u0644\u0652\u0645\u064F\u0624\u0652\u0645\u0650\u0646\u0650\u064A\u0646\u064E \u0623\u064E\u0628\u0650\u064A \u062D\u064E\u0641\u0652\u0635\u064D \u0639\u064F\u0645\u064E\u0631\u064E \u0628\u0652\u0646\u0650 \u0627\u0644\u0652\u062E\u064E\u0637\u064E\u0651\u0627\u0628\u0650 \u0631\u064E\u0636\u0650\u064A\u064E \u0627\u0644\u0644\u064E\u0651\u0647\u064F \u0639\u064E\u0646\u0652\u0647\u064F \u0642\u064E\u0627\u0644\u064E: \u0633\u064E\u0645\u0650\u0639\u0652\u062A\u064F \u0631\u064E\u0633\u064F\u0648\u0644\u064E \u0627\u0644\u0644\u064E\u0651\u0647\u0650 \u0635\u064E\u0644\u064E\u0651\u0649 \u0627\u0644\u0644\u064E\u0651\u0647\u064F \u0639\u064E\u0644\u064E\u064A\u0652\u0647\u0650 \u0648\u064E\u0633\u064E\u0644\u064E\u0651\u0645\u064E \u064A\u064E\u0642\u064F\u0648\u0644\u064F: \xAB\u0625\u0650\u0646\u064E\u0651\u0645\u064E\u0627 \u0627\u0644\u0652\u0623\u064E\u0639\u0652\u0645\u064E\u0627\u0644\u064F \u0628\u0650\u0627\u0644\u0646\u0650\u0651\u064A\u064E\u0651\u0627\u062A\u0650\u060C \u0648\u064E\u0625\u0650\u0646\u064E\u0651\u0645\u064E\u0627 \u0644\u0650\u0643\u064F\u0644\u0650\u0651 \u0627\u0645\u0652\u0631\u0650\u0626\u064D \u0645\u064E\u0627 \u0646\u064E\u0648\u064E\u0649\u060C \u0641\u064E\u0645\u064E\u0646\u0652 \u0643\u064E\u0627\u0646\u064E\u062A\u0652 \u0647\u0650\u062C\u0652\u0631\u064E\u062A\u064F\u0647\u064F \u0625\u0650\u0644\u064E\u0649 \u0627\u0644\u0644\u064E\u0651\u0647\u0650 \u0648\u064E\u0631\u064E\u0633\u064F\u0648\u0644\u0650\u0647\u0650 \u0641\u064E\u0647\u0650\u062C\u0652\u0631\u064E\u062A\u064F\u0647\u064F \u0625\u0650\u0644\u064E\u0649 \u0627\u0644\u0644\u064E\u0651\u0647\u0650 \u0648\u064E\u0631\u064E\u0633\u064F\u0648\u0644\u0650\u0647\u0650\u060C \u0648\u064E\u0645\u064E\u0646\u0652 \u0643\u064E\u0627\u0646\u064E\u062A\u0652 \u0647\u0650\u062C\u0652\u0631\u064E\u062A\u064F\u0647\u064F \u0644\u0650\u062F\u064F\u0646\u0652\u064A\u064E\u0627 \u064A\u064F\u0635\u0650\u064A\u0628\u064F\u0647\u064E\u0627 \u0623\u064E\u0648\u0652 \u0627\u0645\u0652\u0631\u064E\u0623\u064E\u0629\u064D \u064A\u064E\u0646\u0652\u0643\u0650\u062D\u064F\u0647\u064E\u0627 \u0641\u064E\u0647\u0650\u062C\u0652\u0631\u064E\u062A\u064F\u0647\u064F \u0625\u0650\u0644\u064E\u0649 \u0645\u064E\u0627 \u0647\u064E\u0627\u062C\u064E\u0631\u064E \u0625\u0650\u0644\u064E\u064A\u0652\u0647\u0650\xBB.",
    narrator: "\u0639\u0645\u0631 \u0628\u0646 \u0627\u0644\u062E\u0637\u0627\u0628 \u0631\u0636\u064A \u0627\u0644\u0644\u0647 \u0639\u0646\u0647",
    grade: "\u0645\u062A\u0641\u0642 \u0639\u0644\u064A\u0647 (\u0635\u062D\u064A\u062D)",
    topics: ["\u0627\u0644\u0646\u064A\u0629", "\u0627\u0644\u0625\u062E\u0644\u0627\u0635"]
  },
  {
    id: "muslim-patience",
    bookId: "muslim",
    bookName: "\u0635\u062D\u064A\u062D \u0645\u0633\u0644\u0645",
    number: "2999",
    title: "\u0639\u062C\u0628\u0627\u064B \u0644\u0623\u0645\u0631 \u0627\u0644\u0645\u0624\u0645\u0646 (\u0627\u0644\u0635\u0628\u0631 \u0648\u0627\u0644\u0634\u0643\u0631)",
    text: "\u0639\u064E\u0646\u0652 \u0635\u064F\u0647\u064E\u064A\u0652\u0628\u064D \u0631\u064E\u0636\u0650\u064A\u064E \u0627\u0644\u0644\u064E\u0651\u0647\u064F \u0639\u064E\u0646\u0652\u0647\u064F \u0642\u064E\u0627\u0644\u064E: \u0642\u064E\u0627\u0644\u064E \u0631\u064E\u0633\u064F\u0648\u0644\u064F \u0627\u0644\u0644\u064E\u0651\u0647\u0650 \u0635\u064E\u0644\u064E\u0651\u0649 \u0627\u0644\u0644\u064E\u0651\u0647\u064F \u0639\u064E\u0644\u064E\u064A\u0652\u0647\u0650 \u0648\u064E\u0633\u064E\u0644\u064E\u0651\u0645\u064E: \xAB\u0639\u064E\u062C\u064E\u0628\u064B\u0627 \u0644\u0650\u0623\u064E\u0645\u0652\u0631\u0650 \u0627\u0644\u0652\u0645\u064F\u0624\u0652\u0645\u0650\u0646\u0650\u060C \u0625\u0650\u0646\u064E\u0651 \u0623\u064E\u0645\u0652\u0631\u064E\u0647\u064F \u0643\u064F\u0644\u064E\u0651\u0647\u064F \u062E\u064E\u064A\u0652\u0631\u064C\u060C \u0648\u064E\u0644\u064E\u064A\u0652\u0633\u064E \u0630\u064E\u0627\u0643\u064E \u0644\u0650\u0623\u064E\u062D\u064E\u062F\u064D \u0625\u0650\u0644\u064E\u0651\u0627 \u0644\u0650\u0644\u0652\u0645\u064F\u0624\u0652\u0645\u0650\u0646\u0650\u061B \u0625\u0650\u0646\u0652 \u0623\u064E\u0635\u064E\u0627\u0628\u064E\u062A\u0652\u0647\u064F \u0633\u064E\u0631\u064E\u0651\u0627\u0621\u064F \u0634\u064E\u0643\u064E\u0631\u064E \u0641\u064E\u0643\u064E\u0627\u0646\u064E \u062E\u064E\u064A\u0652\u0631\u064B\u0627 \u0644\u064E\u0647\u064F\u060C \u0648\u064E\u0625\u0650\u0646\u0652 \u0623\u064E\u0635\u064E\u0627\u0628\u064E\u062A\u0652\u0647\u064F \u0636\u064E\u0631\u064E\u0651\u0627\u0621\u064F \u0635\u064E\u0628\u064E\u0631\u064E \u0641\u064E\u0643\u064E\u0627\u0646\u064E \u062E\u064E\u064A\u0652\u0631\u064B\u0627 \u0644\u064E\u0647\u064F\xBB.",
    narrator: "\u0635\u0647\u064A\u0628 \u0627\u0644\u0631\u0648\u0645\u064A \u0631\u0636\u064A \u0627\u0644\u0644\u0647 \u0639\u0646\u0647",
    grade: "\u0631\u0648\u0627\u0647 \u0645\u0633\u0644\u0645 (\u0635\u062D\u064A\u062D)",
    topics: ["\u0627\u0644\u0635\u0628\u0631", "\u0627\u0644\u0634\u0643\u0631"]
  },
  {
    id: "bukhari-truth",
    bookId: "bukhari",
    bookName: "\u0635\u062D\u064A\u062D \u0627\u0644\u0628\u062E\u0627\u0631\u064A",
    number: "6094",
    title: "\u0627\u0644\u0635\u062F\u0642 \u064A\u0647\u062F\u064A \u0625\u0644\u0649 \u0627\u0644\u0628\u0631",
    text: "\u0639\u064E\u0646\u0652 \u0639\u064E\u0628\u0652\u062F\u0650 \u0627\u0644\u0644\u064E\u0651\u0647\u0650 \u0628\u0652\u0646\u0650 \u0645\u064E\u0633\u0652\u0639\u064F\u0648\u062F\u064D \u0631\u064E\u0636\u0650\u064A\u064E \u0627\u0644\u0644\u064E\u0651\u0647\u064F \u0639\u064E\u0646\u0652\u0647\u064F \u0639\u064E\u0646\u0650 \u0627\u0644\u0646\u064E\u0651\u0628\u0650\u064A\u0650\u0651 \u0635\u064E\u0644\u064E\u0651\u0649 \u0627\u0644\u0644\u064E\u0651\u0647\u064F \u0639\u064E\u0644\u064E\u064A\u0652\u0647\u0650 \u0648\u064E\u0633\u064E\u0644\u064E\u0651\u0645\u064E \u0642\u064E\u0627\u0644\u064E: \xAB\u0625\u0650\u0646\u064E\u0651 \u0627\u0644\u0635\u0650\u0651\u062F\u0652\u0642\u064E \u064A\u064E\u0647\u0652\u062F\u0650\u064A \u0625\u0650\u0644\u064E\u0649 \u0627\u0644\u0652\u0628\u0650\u0631\u0650\u0651\u060C \u0648\u064E\u0625\u0650\u0646\u064E\u0651 \u0627\u0644\u0652\u0628\u0650\u0631\u064E\u0651 \u064A\u064E\u0647\u0652\u062F\u0650\u064A \u0625\u0650\u0644\u064E\u0649 \u0627\u0644\u0652\u062C\u064E\u0646\u064E\u0651\u0629\u0650\u060C \u0648\u064E\u0625\u0650\u0646\u064E\u0651 \u0627\u0644\u0631\u064E\u0651\u062C\u064F\u0644\u064E \u0644\u064E\u064A\u064E\u0635\u0652\u062F\u064F\u0642\u064F \u062D\u064E\u062A\u064E\u0651\u0649 \u064A\u064E\u0643\u064F\u0648\u0646\u064E \u0635\u0650\u062F\u0650\u0651\u064A\u0642\u064B\u0627\u060C \u0648\u064E\u0625\u0650\u0646\u064E\u0651 \u0627\u0644\u0652\u0643\u064E\u0630\u0650\u0628\u064E \u064A\u064E\u0647\u0652\u062F\u0650\u064A \u0625\u0650\u0644\u064E\u0649 \u0627\u0644\u0652\u0641\u064F\u062C\u064F\u0648\u0631\u0650\u060C \u0648\u064E\u0625\u0650\u0646\u064E\u0651 \u0627\u0644\u0652\u0641\u064F\u062C\u064F\u0648\u0631\u064E \u064A\u064E\u0647\u0652\u062F\u0650\u064A \u0625\u0650\u0644\u064E\u0649 \u0627\u0644\u0646\u064E\u0651\u0627\u0631\u0650\u060C \u0648\u064E\u0625\u0650\u0646\u064E\u0651 \u0627\u0644\u0631\u064E\u0651\u062C\u064F\u0644\u064E \u0644\u064E\u064A\u064E\u0643\u0652\u0630\u0650\u0628\u064F \u062D\u064E\u062A\u064E\u0651\u0649 \u064A\u064F\u0643\u0652\u062A\u064E\u0628\u064E \u0639\u0650\u0646\u0652\u062F\u064E \u0627\u0644\u0644\u064E\u0651\u0647\u0650 \u0643\u064E\u0630\u064E\u0651\u0627\u0628\u064B\u0627\xBB.",
    narrator: "\u0639\u0628\u062F \u0627\u0644\u0644\u0647 \u0628\u0646 \u0645\u0633\u0639\u0648\u062F \u0631\u0636\u064A \u0627\u0644\u0644\u0647 \u0639\u0646\u0647",
    grade: "\u0631\u0648\u0627\u0647 \u0627\u0644\u0628\u062E\u0627\u0631\u064A \u0648\u0645\u0633\u0644\u0645 (\u0635\u062D\u064A\u062D)",
    topics: ["\u0627\u0644\u0635\u062F\u0642", "\u062D\u0633\u0646 \u0627\u0644\u062E\u0644\u0642", "\u0627\u0644\u062C\u0646\u0629"]
  },
  {
    id: "bukhari-parents",
    bookId: "bukhari",
    bookName: "\u0635\u062D\u064A\u062D \u0627\u0644\u0628\u062E\u0627\u0631\u064A",
    number: "5971",
    title: "\u0623\u062D\u0642 \u0627\u0644\u0646\u0627\u0633 \u0628\u062D\u0633\u0646 \u0627\u0644\u0635\u062D\u0628\u0629 (\u0628\u0631 \u0627\u0644\u0648\u0627\u0644\u062F\u064A\u0646)",
    text: "\u0639\u064E\u0646\u0652 \u0623\u064E\u0628\u0650\u064A \u0647\u064F\u0631\u064E\u064A\u0652\u0631\u064E\u0629\u064E \u0631\u064E\u0636\u0650\u064A\u064E \u0627\u0644\u0644\u064E\u0651\u0647\u064F \u0639\u064E\u0646\u0652\u0647\u064F \u0642\u064E\u0627\u0644\u064E: \u062C\u064E\u0627\u0621\u064E \u0631\u064E\u062C\u064F\u0644\u064C \u0625\u0650\u0644\u064E\u0649 \u0631\u064E\u0633\u064F\u0648\u0644\u0650 \u0627\u0644\u0644\u064E\u0651\u0647\u0650 \u0635\u064E\u0644\u064E\u0651\u0649 \u0627\u0644\u0644\u064E\u0651\u0647\u064F \u0639\u064E\u0644\u064E\u064A\u0652\u0647\u0650 \u0648\u064E\u0633\u064E\u0644\u064E\u0651\u0645\u064E \u0641\u064E\u0642\u064E\u0627\u0644\u064E: \u064A\u064E\u0627 \u0631\u064E\u0633\u064F\u0648\u0644\u064E \u0627\u0644\u0644\u064E\u0651\u0647\u0650\u060C \u0645\u064E\u0646\u0652 \u0623\u064E\u062D\u064E\u0642\u064F\u0651 \u0627\u0644\u0646\u064E\u0651\u0627\u0633\u0650 \u0628\u0650\u062D\u064F\u0633\u0652\u0646\u0650 \u0635\u064E\u062D\u064E\u0627\u0628\u064E\u062A\u0650\u064A\u061F \u0642\u064E\u0627\u0644\u064E: \xAB\u0623\u064F\u0645\u064F\u0651\u0643\u064E\xBB. \u0642\u064E\u0627\u0644\u064E: \u062B\u064F\u0645\u064E\u0651 \u0645\u064E\u0646\u0652\u061F \u0642\u064E\u0627\u0644\u064E: \xAB\u062B\u064F\u0645\u064E\u0651 \u0623\u064F\u0645\u064F\u0651\u0643\u064E\xBB. \u0642\u064E\u0627\u0644\u064E: \u062B\u064F\u0645\u064E\u0651 \u0645\u064E\u0646\u0652\u061F \u0642\u064E\u0627\u0644\u064E: \xAB\u062B\u064F\u0645\u064E\u0651 \u0623\u064F\u0645\u064F\u0651\u0643\u064E\xBB. \u0642\u064E\u0627\u0644\u064E: \u062B\u064F\u0645\u064E\u0651 \u0645\u064E\u0646\u0652\u061F \u0642\u064E\u0627\u0644\u064E: \xAB\u062B\u064F\u0645\u064E\u0651 \u0623\u064E\u0628\u064F\u0648\u0643\u064E\xBB.",
    narrator: "\u0623\u0628\u0648 \u0647\u0631\u064A\u0631\u0629 \u0631\u0636\u064A \u0627\u0644\u0644\u0647 \u0639\u0646\u0647",
    grade: "\u0631\u0648\u0627\u0647 \u0627\u0644\u0628\u062E\u0627\u0631\u064A \u0648\u0645\u0633\u0644\u0645 (\u0635\u062D\u064A\u062D)",
    topics: ["\u0628\u0631 \u0627\u0644\u0648\u0627\u0644\u062F\u064A\u0646", "\u062D\u0633\u0646 \u0627\u0644\u062E\u0644\u0642"]
  },
  {
    id: "riyad-tawakkul",
    bookId: "riyad",
    bookName: "\u0631\u064A\u0627\u0636 \u0627\u0644\u0635\u0627\u0644\u062D\u064A\u0646",
    number: "79",
    title: "\u0627\u0644\u062A\u0648\u0643\u0644 \u0627\u0644\u0635\u0627\u062F\u0642 \u0639\u0644\u0649 \u0627\u0644\u0644\u0647",
    text: "\u0639\u064E\u0646\u0652 \u0639\u064F\u0645\u064E\u0631\u064E \u0628\u0652\u0646\u0650 \u0627\u0644\u0652\u062E\u064E\u0637\u064E\u0651\u0627\u0628\u0650 \u0631\u064E\u0636\u0650\u064A\u064E \u0627\u0644\u0644\u064E\u0651\u0647\u064F \u0639\u064E\u0646\u0652\u0647\u064F \u0642\u064E\u0627\u0644\u064E: \u0633\u064E\u0645\u0650\u0639\u0652\u062A\u064F \u0631\u064E\u0633\u064F\u0648\u0644\u064E \u0627\u0644\u0644\u064E\u0651\u0647\u0650 \u0635\u064E\u0644\u064E\u0651\u0649 \u0627\u0644\u0644\u064E\u0651\u0647\u064F \u0639\u064E\u0644\u064E\u064A\u0652\u0647\u0650 \u0648\u064E\u0633\u064E\u0644\u064E\u0651\u0645\u064E \u064A\u064E\u0642\u064F\u0648\u0644\u064F: \xAB\u0644\u064E\u0648\u0652 \u0623\u064E\u0646\u064E\u0651\u0643\u064F\u0645\u0652 \u062A\u064E\u062A\u064E\u0648\u064E\u0643\u064E\u0651\u0644\u064F\u0648\u0646\u064E \u0639\u064E\u0644\u064E\u0649 \u0627\u0644\u0644\u064E\u0651\u0647\u0650 \u062D\u064E\u0642\u064E\u0651 \u062A\u064E\u0648\u064E\u0643\u064F\u0651\u0644\u0650\u0647\u0650 \u0644\u064E\u0631\u064E\u0632\u064E\u0642\u064E\u0643\u064F\u0645\u0652 \u0643\u064E\u0645\u064E\u0627 \u064A\u064E\u0631\u0652\u0632\u064F\u0642\u064F \u0627\u0644\u0637\u064E\u0651\u064A\u0652\u0631\u064E\u061B \u062A\u064E\u063A\u0652\u062F\u064F\u0648 \u062E\u0650\u0645\u064E\u0627\u0635\u064B\u0627 \u0648\u064E\u062A\u064E\u0631\u064F\u0648\u062D\u064F \u0628\u0650\u0637\u064E\u0627\u0646\u064B\u0627\xBB.",
    narrator: "\u0639\u0645\u0631 \u0628\u0646 \u0627\u0644\u062E\u0637\u0627\u0628 \u0631\u0636\u064A \u0627\u0644\u0644\u0647 \u0639\u0646\u0647",
    grade: "\u062D\u062F\u064A\u062B \u0635\u062D\u064A\u062D \u2014 \u0631\u0648\u0627\u0647 \u0627\u0644\u062A\u0631\u0645\u0630\u064A \u0648\u0635\u062D\u062D\u0647 \u0627\u0644\u0623\u0644\u0628\u0627\u0646\u064A",
    topics: ["\u0627\u0644\u062A\u0648\u0643\u0644", "\u0627\u0644\u0631\u0632\u0642"]
  },
  {
    id: "bukhari-dhikr",
    bookId: "bukhari",
    bookName: "\u0635\u062D\u064A\u062D \u0627\u0644\u0628\u062E\u0627\u0631\u064A",
    number: "6406",
    title: "\u0643\u0644\u0645\u062A\u0627\u0646 \u062E\u0641\u064A\u0641\u062A\u0627\u0646 \u0639\u0644\u0649 \u0627\u0644\u0644\u0633\u0627\u0646",
    text: "\u0639\u064E\u0646\u0652 \u0623\u064E\u0628\u0650\u064A \u0647\u064F\u0631\u064E\u064A\u0652\u0631\u064E\u0629\u064E \u0631\u064E\u0636\u0650\u064A\u064E \u0627\u0644\u0644\u064E\u0651\u0647\u064F \u0639\u064E\u0646\u0652\u0647\u064F \u0642\u064E\u0627\u0644\u064E: \u0642\u064E\u0627\u0644\u064E \u0627\u0644\u0646\u064E\u0651\u0628\u0650\u064A\u064F\u0651 \u0635\u064E\u0644\u064E\u0651\u0649 \u0627\u0644\u0644\u064E\u0651\u0647\u064F \u0639\u064E\u0644\u064E\u064A\u0652\u0647\u0650 \u0648\u064E\u0633\u064E\u0644\u064E\u0651\u0645\u064E: \xAB\u0643\u064E\u0644\u0650\u0645\u064E\u062A\u064E\u0627\u0646\u0650 \u062D\u064E\u0628\u0650\u064A\u0628\u064E\u062A\u064E\u0627\u0646\u0650 \u0625\u0650\u0644\u064E\u0649 \u0627\u0644\u0631\u064E\u0651\u062D\u0652\u0645\u064E\u0640\u0670\u0646\u0650\u060C \u062E\u064E\u0641\u0650\u064A\u0641\u064E\u062A\u064E\u0627\u0646\u0650 \u0639\u064E\u0644\u064E\u0649 \u0627\u0644\u0644\u0650\u0651\u0633\u064E\u0627\u0646\u0650\u060C \u062B\u064E\u0642\u0650\u064A\u0644\u064E\u062A\u064E\u0627\u0646\u0650 \u0641\u0650\u064A \u0627\u0644\u0652\u0645\u0650\u064A\u0632\u064E\u0627\u0646\u0650: \u0633\u064F\u0628\u0652\u062D\u064E\u0627\u0646\u064E \u0627\u0644\u0644\u064E\u0651\u0647\u0650 \u0648\u064E\u0628\u0650\u062D\u064E\u0645\u0652\u062F\u0650\u0647\u0650\u060C \u0633\u064F\u0628\u0652\u062D\u064E\u0627\u0646\u064E \u0627\u0644\u0644\u064E\u0651\u0647\u0650 \u0627\u0644\u0652\u0639\u064E\u0638\u0650\u064A\u0645\u0650\xBB.",
    narrator: "\u0623\u0628\u0648 \u0647\u0631\u064A\u0631\u0629 \u0631\u0636\u064A \u0627\u0644\u0644\u0647 \u0639\u0646\u0647",
    grade: "\u0645\u062A\u0641\u0642 \u0639\u0644\u064A\u0647 (\u0635\u062D\u064A\u062D)",
    topics: ["\u0627\u0644\u0630\u0643\u0631", "\u0627\u0644\u062A\u0633\u0628\u064A\u062D"]
  },
  {
    id: "nawawi-18",
    bookId: "nawawi40",
    bookName: "\u0627\u0644\u0623\u0631\u0628\u0639\u0648\u0646 \u0627\u0644\u0646\u0648\u0648\u064A\u0629",
    number: "18",
    title: "\u0627\u062A\u0642 \u0627\u0644\u0644\u0647 \u062D\u064A\u062B\u0645\u0627 \u0643\u0646\u062A \u0648\u062D\u0633\u0646 \u0627\u0644\u062E\u0644\u0642",
    text: "\u0639\u064E\u0646\u0652 \u0623\u064E\u0628\u0650\u064A \u0630\u064E\u0631\u064D\u0651 \u062C\u064F\u0646\u0652\u062F\u064E\u0628\u0650 \u0628\u0652\u0646\u0650 \u062C\u064F\u0646\u064E\u0627\u062F\u064E\u0629\u064E \u0648\u064E\u0623\u064E\u0628\u0650\u064A \u0639\u064E\u0628\u0652\u062F\u0650 \u0627\u0644\u0631\u064E\u0651\u062D\u0652\u0645\u064E\u0646\u0650 \u0645\u064F\u0639\u064E\u0627\u0630\u0650 \u0628\u0652\u0646\u0650 \u062C\u064E\u0628\u064E\u0644\u064D \u0631\u064E\u0636\u0650\u064A\u064E \u0627\u0644\u0644\u064E\u0651\u0647\u064F \u0639\u064E\u0646\u0652\u0647\u064F\u0645\u064E\u0627 \u0639\u064E\u0646\u0652 \u0631\u064E\u0633\u064F\u0648\u0644\u0650 \u0627\u0644\u0644\u064E\u0651\u0647\u0650 \u0635\u064E\u0644\u064E\u0651\u0649 \u0627\u0644\u0644\u064E\u0651\u0647\u064F \u0639\u064E\u0644\u064E\u064A\u0652\u0647\u0650 \u0648\u064E\u0633\u064E\u0644\u064E\u0651\u0645\u064E \u0642\u064E\u0627\u0644\u064E: \xAB\u0627\u062A\u064E\u0651\u0642\u0650 \u0627\u0644\u0644\u064E\u0651\u0647\u064E \u062D\u064E\u064A\u0652\u062B\u064F\u0645\u064E\u0627 \u0643\u064F\u0646\u0652\u062A\u064E\u060C \u0648\u064E\u0623\u064E\u062A\u0652\u0628\u0650\u0639\u0650 \u0627\u0644\u0633\u064E\u0651\u064A\u0650\u0651\u0626\u064E\u0629\u064E \u0627\u0644\u0652\u062D\u064E\u0633\u064E\u0646\u064E\u0629\u064E \u062A\u064E\u0645\u0652\u062D\u064F\u0647\u064E\u0627\u060C \u0648\u064E\u062E\u064E\u0627\u0644\u0650\u0642\u0650 \u0627\u0644\u0646\u064E\u0651\u0627\u0633\u064E \u0628\u0650\u062E\u064F\u0644\u064F\u0642\u064D \u062D\u064E\u0633\u064E\u0646\u064D\xBB.",
    narrator: "\u0623\u0628\u0648 \u0630\u0631 \u0627\u0644\u063A\u0641\u0627\u0631\u064A \u0648\u0645\u0639\u0627\u0630 \u0628\u0646 \u062C\u0628\u0644 \u0631\u0636\u064A \u0627\u0644\u0644\u0647 \u0639\u0646\u0647\u0645\u0627",
    grade: "\u062D\u062F\u064A\u062B \u062D\u0633\u0646 \u0635\u062D\u064A\u062D \u2014 \u0631\u0648\u0627\u0647 \u0627\u0644\u062A\u0631\u0645\u0630\u064A",
    topics: ["\u062D\u0633\u0646 \u0627\u0644\u062E\u0644\u0642", "\u0627\u0644\u062A\u0642\u0648\u0649"]
  },
  {
    id: "riyad-patience-2",
    bookId: "riyad",
    bookName: "\u0631\u064A\u0627\u0636 \u0627\u0644\u0635\u0627\u0644\u062D\u064A\u0646",
    number: "27",
    title: "\u0645\u0627 \u064A\u0635\u064A\u0628 \u0627\u0644\u0645\u0633\u0644\u0645 \u0645\u0646 \u0646\u0635\u0628 \u0648\u0644\u0627 \u0648\u0635\u0628",
    text: "\u0639\u064E\u0646\u0652 \u0623\u064E\u0628\u0650\u064A \u0633\u064E\u0639\u0650\u064A\u062F\u064D \u0648\u064E\u0623\u064E\u0628\u0650\u064A \u0647\u064F\u0631\u064E\u064A\u0652\u0631\u064E\u0629\u064E \u0631\u064E\u0636\u0650\u064A\u064E \u0627\u0644\u0644\u064E\u0651\u0647\u064F \u0639\u064E\u0646\u0652\u0647\u064F\u0645\u064E\u0627 \u0639\u064E\u0646\u0650 \u0627\u0644\u0646\u064E\u0651\u0628\u0650\u064A\u0650\u0651 \u0635\u064E\u0644\u064E\u0651\u0649 \u0627\u0644\u0644\u064E\u0651\u0647\u064F \u0639\u064E\u0644\u064E\u064A\u0652\u0647\u0650 \u0648\u064E\u0633\u064E\u0644\u064E\u0651\u0645\u064E \u0642\u064E\u0627\u0644\u064E: \xAB\u0645\u064E\u0627 \u064A\u064F\u0635\u0650\u064A\u0628\u064F \u0627\u0644\u0652\u0645\u064F\u0633\u0652\u0644\u0650\u0645\u064E \u0645\u0650\u0646\u0652 \u0646\u064E\u0635\u064E\u0628\u064D \u0648\u064E\u0644\u064E\u0627 \u0648\u064E\u0635\u064E\u0628\u064D \u0648\u064E\u0644\u064E\u0627 \u0647\u064E\u0645\u064D\u0651 \u0648\u064E\u0644\u064E\u0627 \u062D\u064E\u0632\u064E\u0646\u064D \u0648\u064E\u0644\u064E\u0627 \u0623\u064E\u0630\u064B\u0649 \u0648\u064E\u0644\u064E\u0627 \u063A\u064E\u0645\u064D\u0651 \u062D\u064E\u062A\u064E\u0651\u0649 \u0627\u0644\u0634\u064E\u0651\u0648\u0652\u0643\u064E\u0629\u0650 \u064A\u064F\u0634\u064E\u0627\u0643\u064F\u0647\u064E\u0627 \u0625\u0650\u0644\u064E\u0651\u0627 \u0643\u064E\u0641\u064E\u0651\u0631\u064E \u0627\u0644\u0644\u064E\u0651\u0647\u064F \u0628\u0650\u0647\u064E\u0627 \u0645\u0650\u0646\u0652 \u062E\u064E\u0637\u064E\u0627\u064A\u064E\u0627\u0647\u064F\xBB.",
    narrator: "\u0623\u0628\u0648 \u0633\u0639\u064A\u062F \u0627\u0644\u062E\u062F\u0631\u064A \u0648\u0623\u0628\u0648 \u0647\u0631\u064A\u0631\u0629 \u0631\u0636\u064A \u0627\u0644\u0644\u0647 \u0639\u0646\u0647\u0645\u0627",
    grade: "\u0645\u062A\u0641\u0642 \u0639\u0644\u064A\u0647 (\u0635\u062D\u064A\u062D)",
    topics: ["\u0627\u0644\u0635\u0628\u0631", "\u0627\u0644\u0627\u0628\u062A\u0644\u0627\u0621"]
  },
  {
    id: "muslim-parents-2",
    bookId: "muslim",
    bookName: "\u0635\u062D\u064A\u062D \u0645\u0633\u0644\u0645",
    number: "2551",
    title: "\u0631\u063A\u0645 \u0623\u0646\u0641 \u0645\u0646 \u0623\u062F\u0631\u0643 \u0623\u0628\u0648\u064A\u0647",
    text: "\u0639\u064E\u0646\u0652 \u0623\u064E\u0628\u0650\u064A \u0647\u064F\u0631\u064E\u064A\u0652\u0631\u064E\u0629\u064E \u0631\u064E\u0636\u0650\u064A\u064E \u0627\u0644\u0644\u064E\u0651\u0647\u064F \u0639\u064E\u0646\u0652\u0647\u064F \u0639\u064E\u0646\u0650 \u0627\u0644\u0646\u064E\u0651\u0628\u0650\u064A\u0650\u0651 \u0635\u064E\u0644\u064E\u0651\u0649 \u0627\u0644\u0644\u064E\u0651\u0647\u064F \u0639\u064E\u0644\u064E\u064A\u0652\u0647\u0650 \u0648\u064E\u0633\u064E\u0644\u064E\u0651\u0645\u064E \u0642\u064E\u0627\u0644\u064E: \xAB\u0631\u064E\u063A\u0650\u0645\u064E \u0623\u064E\u0646\u0652\u0641\u064F\u060C \u062B\u064F\u0645\u064E\u0651 \u0631\u064E\u063A\u0650\u0645\u064E \u0623\u064E\u0646\u0652\u0641\u064F\u060C \u062B\u064F\u0645\u064E\u0651 \u0631\u064E\u063A\u0650\u0645\u064E \u0623\u064E\u0646\u0652\u0641\u064F\xBB. \u0642\u0650\u064A\u0644\u064E: \u0645\u064E\u0646\u0652 \u064A\u064E\u0627 \u0631\u064E\u0633\u064F\u0648\u0644\u064E \u0627\u0644\u0644\u064E\u0651\u0647\u0650\u061F \u0642\u064E\u0627\u0644\u064E: \xAB\u0645\u064E\u0646\u0652 \u0623\u064E\u062F\u0652\u0631\u064E\u0643\u064E \u0623\u064E\u0628\u064E\u0648\u064E\u064A\u0652\u0647\u0650 \u0639\u0650\u0646\u0652\u062F\u064E \u0627\u0644\u0652\u0643\u0650\u0628\u064E\u0631\u0650 \u0623\u064E\u062D\u064E\u062F\u064E\u0647\u064F\u0645\u064E\u0627 \u0623\u064E\u0648\u0652 \u0643\u0650\u0644\u064E\u064A\u0652\u0647\u0650\u0645\u064E\u0627 \u0641\u064E\u0644\u064E\u0645\u0652 \u064A\u064E\u062F\u0652\u062E\u064F\u0644\u0650 \u0627\u0644\u0652\u062C\u064E\u0646\u064E\u0651\u0629\u064E\xBB.",
    narrator: "\u0623\u0628\u0648 \u0647\u0631\u064A\u0631\u0629 \u0631\u0636\u064A \u0627\u0644\u0644\u0647 \u0639\u0646\u0647",
    grade: "\u0631\u0648\u0627\u0647 \u0645\u0633\u0644\u0645 (\u0635\u062D\u064A\u062D)",
    topics: ["\u0628\u0631 \u0627\u0644\u0648\u0627\u0644\u062F\u064A\u0646", "\u0627\u0644\u062C\u0646\u0629"]
  },
  {
    id: "nawawi-15",
    bookId: "nawawi40",
    bookName: "\u0627\u0644\u0623\u0631\u0628\u0639\u0648\u0646 \u0627\u0644\u0646\u0648\u0648\u064A\u0629",
    number: "15",
    title: "\u0641\u0644\u064A\u0642\u0644 \u062E\u064A\u0631\u0627\u064B \u0623\u0648 \u0644\u064A\u0635\u0645\u062A",
    text: "\u0639\u064E\u0646\u0652 \u0623\u064E\u0628\u0650\u064A \u0647\u064F\u0631\u064E\u064A\u0652\u0631\u064E\u0629\u064E \u0631\u064E\u0636\u0650\u064A\u064E \u0627\u0644\u0644\u064E\u0651\u0647\u064F \u0639\u064E\u0646\u0652\u0647\u064F \u0623\u064E\u0646\u064E\u0651 \u0631\u064E\u0633\u064F\u0648\u0644\u064E \u0627\u0644\u0644\u064E\u0651\u0647\u0650 \u0635\u064E\u0644\u064E\u0651\u0649 \u0627\u0644\u0644\u064E\u0651\u0647\u064F \u0639\u064E\u0644\u064E\u064A\u0652\u0647\u0650 \u0648\u064E\u0633\u064E\u0644\u064E\u0651\u0645\u064E \u0642\u064E\u0627\u0644\u064E: \xAB\u0645\u064E\u0646\u0652 \u0643\u064E\u0627\u0646\u064E \u064A\u064F\u0624\u0652\u0645\u0650\u0646\u064F \u0628\u0650\u0627\u0644\u0644\u064E\u0651\u0647\u0650 \u0648\u064E\u0627\u0644\u0652\u064A\u064E\u0648\u0652\u0645\u0650 \u0627\u0644\u0652\u0622\u062E\u0650\u0631\u0650 \u0641\u064E\u0644\u0652\u064A\u064E\u0642\u064F\u0644\u0652 \u062E\u064E\u064A\u0652\u0631\u064B\u0627 \u0623\u064E\u0648\u0652 \u0644\u0650\u064A\u064E\u0635\u0652\u0645\u064F\u062A\u0652\u060C \u0648\u064E\u0645\u064E\u0646\u0652 \u0643\u064E\u0627\u0646\u064E \u064A\u064F\u0624\u0652\u0645\u0650\u0646\u064F \u0628\u0650\u0627\u0644\u0644\u064E\u0651\u0647\u0650 \u0648\u064E\u0627\u0644\u0652\u064A\u064E\u0648\u0652\u0645\u0650 \u0627\u0644\u0652\u0622\u062E\u0650\u0631\u0650 \u0641\u064E\u0644\u0652\u064A\u064F\u0643\u0652\u0631\u0650\u0645\u0652 \u062C\u064E\u0627\u0631\u064E\u0647\u064F\u060C \u0648\u064E\u0645\u064E\u0646\u0652 \u0643\u064E\u0627\u0646\u064E \u064A\u064F\u0624\u0652\u0645\u0650\u0646\u064F \u0628\u0650\u0627\u0644\u0644\u064E\u0651\u0647\u0650 \u0648\u064E\u0627\u0644\u0652\u064A\u064E\u0648\u0652\u0645\u0650 \u0627\u0644\u0652\u0622\u062E\u0650\u0631\u0650 \u0641\u064E\u0644\u0652\u064A\u064F\u0643\u0652\u0631\u0650\u0645\u0652 \u0636\u064E\u064A\u0652\u0641\u064E\u0647\u064F\xBB.",
    narrator: "\u0623\u0628\u0648 \u0647\u0631\u064A\u0631\u0629 \u0631\u0636\u064A \u0627\u0644\u0644\u0647 \u0639\u0646\u0647",
    grade: "\u0645\u062A\u0641\u0642 \u0639\u0644\u064A\u0647 (\u0635\u062D\u064A\u062D)",
    topics: ["\u062D\u0633\u0646 \u0627\u0644\u062E\u0644\u0642", "\u0627\u0644\u0635\u062F\u0642"]
  },
  {
    id: "riyad-knowledge",
    bookId: "riyad",
    bookName: "\u0631\u064A\u0627\u0636 \u0627\u0644\u0635\u0627\u0644\u062D\u064A\u0646",
    number: "1381",
    title: "\u0645\u0646 \u0633\u0644\u0643 \u0637\u0631\u064A\u0642\u0627\u064B \u064A\u0644\u062A\u0645\u0633 \u0641\u064A\u0647 \u0639\u0644\u0645\u0627\u064B",
    text: "\u0639\u064E\u0646\u0652 \u0623\u064E\u0628\u0650\u064A \u0647\u064F\u0631\u064E\u064A\u0652\u0631\u064E\u0629\u064E \u0631\u064E\u0636\u0650\u064A\u064E \u0627\u0644\u0644\u064E\u0651\u0647\u064F \u0639\u064E\u0646\u0652\u0647\u064F \u0623\u064E\u0646\u064E\u0651 \u0631\u064E\u0633\u064F\u0648\u0644\u064E \u0627\u0644\u0644\u064E\u0651\u0647\u0650 \u0635\u064E\u0644\u064E\u0651\u0649 \u0627\u0644\u0644\u064E\u0651\u0647\u064F \u0639\u064E\u0644\u064E\u064A\u0652\u0647\u0650 \u0648\u064E\u0633\u064E\u0644\u064E\u0651\u0645\u064E \u0642\u064E\u0627\u0644\u064E: \xAB\u0648\u064E\u0645\u064E\u0646\u0652 \u0633\u064E\u0644\u064E\u0643\u064E \u0637\u064E\u0631\u0650\u064A\u0642\u064B\u0627 \u064A\u064E\u0644\u0652\u062A\u064E\u0645\u0650\u0633\u064F \u0641\u0650\u064A\u0647\u0650 \u0639\u0650\u0644\u0652\u0645\u064B\u0627\u060C \u0633\u064E\u0647\u064E\u0651\u0644\u064E \u0627\u0644\u0644\u064E\u0651\u0647\u064F \u0644\u064E\u0647\u064F \u0628\u0650\u0647\u0650 \u0637\u064E\u0631\u0650\u064A\u0642\u064B\u0627 \u0625\u0650\u0644\u064E\u0649 \u0627\u0644\u0652\u062C\u064E\u0646\u064E\u0651\u0629\u0650\xBB.",
    narrator: "\u0623\u0628\u0648 \u0647\u0631\u064A\u0631\u0629 \u0631\u0636\u064A \u0627\u0644\u0644\u0647 \u0639\u0646\u0647",
    grade: "\u0631\u0648\u0627\u0647 \u0645\u0633\u0644\u0645 (\u0635\u062D\u064A\u062D)",
    topics: ["\u0627\u0644\u0639\u0644\u0645", "\u0627\u0644\u062C\u0646\u0629"]
  },
  {
    id: "qudsi-mercy",
    bookId: "qudsi",
    bookName: "\u0627\u0644\u0623\u062D\u0627\u062F\u064A\u062B \u0627\u0644\u0642\u062F\u0633\u064A\u0629",
    number: "1",
    title: "\u0633\u0628\u0642\u062A \u0631\u062D\u0645\u062A\u064A \u063A\u0636\u0628\u064A",
    text: "\u0639\u064E\u0646\u0652 \u0623\u064E\u0628\u0650\u064A \u0647\u064F\u0631\u064E\u064A\u0652\u0631\u064E\u0629\u064E \u0631\u064E\u0636\u0650\u064A\u064E \u0627\u0644\u0644\u064E\u0651\u0647\u064F \u0639\u064E\u0646\u0652\u0647\u064F \u0642\u064E\u0627\u0644\u064E: \u0642\u064E\u0627\u0644\u064E \u0631\u064E\u0633\u064F\u0648\u0644\u064F \u0627\u0644\u0644\u064E\u0651\u0647\u0650 \u0635\u064E\u0644\u064E\u0651\u0649 \u0627\u0644\u0644\u064E\u0651\u0647\u064F \u0639\u064E\u0644\u064E\u064A\u0652\u0647\u0650 \u0648\u064E\u0633\u064E\u0644\u064E\u0651\u0645\u064E: \xAB\u0644\u064E\u0645\u064E\u0651\u0627 \u0642\u064E\u0636\u064E\u0649 \u0627\u0644\u0644\u064E\u0651\u0647\u064F \u0627\u0644\u0652\u062E\u064E\u0644\u0652\u0642\u064E \u0643\u064E\u062A\u064E\u0628\u064E \u0641\u0650\u064A \u0643\u0650\u062A\u064E\u0627\u0628\u0650\u0647\u0650 \u0641\u064E\u0647\u064F\u0648\u064E \u0639\u0650\u0646\u0652\u062F\u064E\u0647\u064F \u0641\u064E\u0648\u0652\u0642\u064E \u0627\u0644\u0652\u0639\u064E\u0631\u0652\u0634\u0650: \u0625\u0650\u0646\u064E\u0651 \u0631\u064E\u062D\u0652\u0645\u064E\u062A\u0650\u064A \u063A\u064E\u0644\u064E\u0628\u064E\u062A\u0652 \u063A\u064E\u0636\u064E\u0628\u0650\u064A\xBB.",
    narrator: "\u0623\u0628\u0648 \u0647\u0631\u064A\u0631\u0629 \u0631\u0636\u064A \u0627\u0644\u0644\u0647 \u0639\u0646\u0647",
    grade: "\u0645\u062A\u0641\u0642 \u0639\u0644\u064A\u0647 (\u0635\u062D\u064A\u062D)",
    topics: ["\u0627\u0644\u0631\u062D\u0645\u0629", "\u0627\u0644\u062A\u0648\u0628\u0629"]
  }
];

// src/data/mediaCatalog.ts
var BUILTIN_MEDIA_ASSETS = [
  {
    id: "proc-rain-forest",
    type: "video",
    category: "rain",
    title: "\u0623\u0645\u0637\u0627\u0631 \u0647\u0627\u062F\u0626\u0629 \u0639\u0644\u0649 \u0627\u0644\u063A\u0627\u0628\u0627\u062A \u0627\u0644\u0643\u062B\u064A\u0641\u0629",
    url: "procedural://rain-forest",
    previewUrl: "/src/assets/images/nature_rain_forest_1798453430111.jpg",
    durationSec: 60,
    source: "procedural",
    aspectHint: "landscape"
  },
  {
    id: "proc-night-stars",
    type: "video",
    category: "night",
    title: "\u0633\u0645\u0627\u0621 \u0627\u0644\u0644\u064A\u0644 \u0648\u0627\u0644\u0646\u062C\u0648\u0645 \u0627\u0644\u0645\u062A\u0644\u0623\u0644\u0626\u0629",
    url: "procedural://night-stars",
    previewUrl: "/src/assets/images/nature_night_sky_1798453430327.jpg",
    durationSec: 60,
    source: "procedural",
    aspectHint: "landscape"
  },
  {
    id: "proc-ocean-twilight",
    type: "video",
    category: "ocean",
    title: "\u0623\u0645\u0648\u0627\u062C \u0627\u0644\u0628\u062D\u0631 \u0627\u0644\u0647\u0627\u062F\u0626\u0629 \u0639\u0646\u062F \u0627\u0644\u063A\u0631\u0648\u0628",
    url: "procedural://ocean-twilight",
    previewUrl: "/src/assets/images/nature_ocean_waves_1798453430442.jpg",
    durationSec: 60,
    source: "procedural",
    aspectHint: "landscape"
  },
  {
    id: "proc-clouds-dawn",
    type: "video",
    category: "clouds",
    title: "\u063A\u064A\u0648\u0645 \u0627\u0644\u0641\u062C\u0631 \u0627\u0644\u0639\u0627\u0628\u0631\u0629 \u0641\u0648\u0642 \u0627\u0644\u062C\u0628\u0627\u0644",
    url: "procedural://clouds-dawn",
    previewUrl: "/src/assets/images/nature_clouds_dawn_1798453430550.jpg",
    durationSec: 60,
    source: "procedural",
    aspectHint: "landscape"
  },
  {
    id: "proc-waterfall-mist",
    type: "video",
    category: "waterfall",
    title: "\u0634\u0644\u0627\u0644 \u0627\u0644\u063A\u0627\u0628\u0629 \u0648\u0627\u0644\u0636\u0628\u0627\u0628 \u0627\u0644\u0635\u0628\u0627\u062D\u064A \u0627\u0644\u0639\u0644\u064A\u0644",
    url: "procedural://waterfall-mist",
    previewUrl: "/src/assets/images/nature_waterfall_mist_1798453430702.jpg",
    durationSec: 60,
    source: "procedural",
    aspectHint: "portrait"
  },
  {
    id: "proc-mountain-sky",
    type: "video",
    category: "mountains",
    title: "\u0648\u0627\u062F\u064A \u0627\u0644\u062C\u0628\u0627\u0644 \u0627\u0644\u0634\u0627\u0645\u062E\u0629 \u0648\u0627\u0644\u0636\u0628\u0627\u0628",
    url: "procedural://mountain-sky",
    previewUrl: "/src/assets/images/nature_mountain_fog_1798453430791.jpg",
    durationSec: 60,
    source: "procedural",
    aspectHint: "portrait"
  },
  {
    id: "kb-rain-forest",
    type: "image",
    category: "rain",
    title: "\u063A\u0627\u0628\u0629 \u0645\u0637\u064A\u0631\u0629 \u0633\u0627\u062D\u0631\u0629 (\u062A\u0643\u0628\u064A\u0631 \u0628\u0637\u064A\u0621)",
    url: "/src/assets/images/nature_rain_forest_1798453430111.jpg",
    previewUrl: "/src/assets/images/nature_rain_forest_1798453430111.jpg",
    durationSec: 45,
    source: "studio",
    aspectHint: "landscape"
  },
  {
    id: "kb-night-sky",
    type: "image",
    category: "night",
    title: "\u0627\u0644\u0645\u062C\u0631\u0629 \u0641\u0648\u0642 \u0642\u0645\u0645 \u0627\u0644\u062C\u0628\u0627\u0644 (\u062A\u0643\u0628\u064A\u0631 \u0628\u0637\u064A\u0621)",
    url: "/src/assets/images/nature_night_sky_1798453430327.jpg",
    previewUrl: "/src/assets/images/nature_night_sky_1798453430327.jpg",
    durationSec: 45,
    source: "studio",
    aspectHint: "landscape"
  },
  {
    id: "kb-ocean-waves",
    type: "image",
    category: "ocean",
    title: "\u0623\u0641\u0642 \u0627\u0644\u0628\u062D\u0631 \u0627\u0644\u0647\u0627\u062F\u0626 \u0648\u0627\u0644\u0645\u062F \u0648\u0627\u0644\u062C\u0632\u0631 (\u062A\u0643\u0628\u064A\u0631 \u0628\u0637\u064A\u0621)",
    url: "/src/assets/images/nature_ocean_waves_1798453430442.jpg",
    previewUrl: "/src/assets/images/nature_ocean_waves_1798453430442.jpg",
    durationSec: 45,
    source: "studio",
    aspectHint: "landscape"
  },
  {
    id: "kb-clouds-dawn",
    type: "image",
    category: "clouds",
    title: "\u0633\u062D\u0628 \u0627\u0644\u0641\u062C\u0631 \u0627\u0644\u0630\u0647\u0628\u064A\u0629 \u0627\u0644\u0645\u062A\u0646\u0627\u062B\u0631\u0629 (\u062A\u0643\u0628\u064A\u0631 \u0628\u0637\u064A\u0621)",
    url: "/src/assets/images/nature_clouds_dawn_1798453430550.jpg",
    previewUrl: "/src/assets/images/nature_clouds_dawn_1798453430550.jpg",
    durationSec: 45,
    source: "studio",
    aspectHint: "landscape"
  },
  {
    id: "kb-waterfall-mist",
    type: "image",
    category: "waterfall",
    title: "\u0634\u0644\u0627\u0644 \u0648\u0633\u0637 \u0627\u0644\u0623\u0634\u062C\u0627\u0631 \u0627\u0644\u062E\u0636\u0631\u0627\u0621 (\u062A\u0643\u0628\u064A\u0631 \u0628\u0637\u064A\u0621)",
    url: "/src/assets/images/nature_waterfall_mist_1798453430702.jpg",
    previewUrl: "/src/assets/images/nature_waterfall_mist_1798453430702.jpg",
    durationSec: 45,
    source: "studio",
    aspectHint: "portrait"
  }
];

// src/utils/timeline.ts
function cleanArabicHadithForSpeech(raw) {
  let text = (raw || "").replace(/[\u200B-\u200F\u061C\u202A-\u202E\u2066-\u2069\uFEFF\u00A0]/g, " ").replace(/ﷺ/g, " \u0635\u0644\u0649 \u0627\u0644\u0644\u0647 \u0639\u0644\u064A\u0647 \u0648\u0633\u0644\u0645 ").replace(/ﷻ/g, " \u062C\u0644 \u062C\u0644\u0627\u0644\u0647 ").replace(/\(\s*ص\s*\)|صلعم/g, " \u0635\u0644\u0649 \u0627\u0644\u0644\u0647 \u0639\u0644\u064A\u0647 \u0648\u0633\u0644\u0645 ").replace(/\(\s*رض\s*\)/g, " \u0631\u0636\u064A \u0627\u0644\u0644\u0647 \u0639\u0646\u0647 ").replace(/\(\s*\([^)]*\)\s*\)/g, " ").replace(/\([^)]*(?:متفق عليه|رواه|أخرجه|صححه|الترمذي|البخاري|مسلم|أبو داود|النسائي|ابن ماجه|الألباني)[^)]*\)/g, " ").replace(/[«»﴿﴾[\]{}*_#"'“”]/g, " ").replace(/[—–|]+/g, "\u060C ").replace(/\s*\/\s*/g, " ").replace(/\.{2,}/g, ".").replace(/،\s*،+/g, "\u060C ").replace(/\s+([.،؛:؟!])/g, "$1").replace(/([.،؛:؟!])([^\s])/g, "$1 $2").replace(/\s+/g, " ").trim();
  text = text.replace(/^[،؛:.\s-]+/, "").trim();
  if (text && !/[.؟!]$/.test(text)) {
    text = text.replace(/[،؛:\s]+$/, "") + ".";
  }
  return text;
}
function recalibrateQuranTimeline(verses) {
  let cursor = 0;
  const calibrated = verses.map((v) => {
    const dur = Math.max(800, Math.round(v.durationMs));
    const startMs = cursor;
    const endMs = startMs + dur;
    cursor = endMs;
    return { ...v, durationMs: dur, startMs, endMs };
  });
  return { verses: calibrated, totalDurationMs: cursor };
}
function getBackgroundAtTime(timeMs, selectedAssets, loopMode, totalDurationMs) {
  if (selectedAssets.length === 0) {
    return { asset: null, localTimeSec: 0, crossfadeAlpha: 0 };
  }
  const safeSec = Math.max(0, timeMs) / 1e3;
  if (loopMode === "single-hold" || selectedAssets.length === 1) {
    const asset = selectedAssets[0];
    const durSec = Math.max(10, asset.durationSec || 45);
    return { asset, localTimeSec: safeSec % durSec, crossfadeAlpha: 0 };
  }
  if (loopMode === "full-continuous") {
    let elapsed2 = 0;
    for (let i = 0; i < selectedAssets.length; i++) {
      const asset = selectedAssets[i];
      const dur = Math.max(10, asset.durationSec || 30);
      if (safeSec < elapsed2 + dur) {
        const localTimeSec = safeSec - elapsed2;
        const remaining = dur - localTimeSec;
        const crossfadeAlpha = i < selectedAssets.length - 1 && remaining < 1.2 ? 1 - remaining / 1.2 : 0;
        return { asset, localTimeSec, crossfadeAlpha };
      }
      elapsed2 += dur;
    }
    const last = selectedAssets[selectedAssets.length - 1];
    const lastDur = Math.max(10, last.durationSec || 30);
    return { asset: last, localTimeSec: Math.max(0, safeSec - elapsed2) % lastDur, crossfadeAlpha: 0 };
  }
  if (loopMode === "auto-extend") {
    const totalSec = Math.max(10, (totalDurationMs || 6e4) / 1e3);
    const segmentSec = totalSec / selectedAssets.length;
    const clampedSec = Math.min(safeSec, totalSec - 1e-3);
    const idx = Math.min(selectedAssets.length - 1, Math.floor(clampedSec / segmentSec));
    const asset = selectedAssets[idx];
    const inSegmentSec = clampedSec - idx * segmentSec;
    const remaining = segmentSec - inSegmentSec;
    const crossfadeWindow = Math.min(1.8, segmentSec * 0.15);
    const crossfadeAlpha = idx < selectedAssets.length - 1 && remaining < crossfadeWindow ? 1 - remaining / crossfadeWindow : 0;
    const assetDur = Math.max(10, asset.durationSec || 45);
    return { asset, localTimeSec: inSegmentSec % assetDur, crossfadeAlpha };
  }
  const totalCycleSec = selectedAssets.reduce((acc, a) => acc + Math.max(12, a.durationSec || 30), 0);
  const timeInCycle = safeSec % totalCycleSec;
  let elapsed = 0;
  for (const asset of selectedAssets) {
    const dur = Math.max(12, asset.durationSec || 30);
    if (timeInCycle < elapsed + dur) {
      const localTimeSec = timeInCycle - elapsed;
      const remaining = dur - localTimeSec;
      const crossfadeAlpha = remaining < 1.2 ? 1 - remaining / 1.2 : 0;
      return { asset, localTimeSec, crossfadeAlpha };
    }
    elapsed += dur;
  }
  return { asset: selectedAssets[0], localTimeSec: 0, crossfadeAlpha: 0 };
}

// src/server/quranData.ts
import fsp from "fs/promises";
import os from "os";
import path from "path";
var QURAN_CACHE_DIR = path.join(os.tmpdir(), "mishkat", "mishkat_quran_cache");
var EDITION_TTL_MS = 30 * 24 * 60 * 60 * 1e3;
var VERSES_TTL_MS = 14 * 24 * 60 * 60 * 1e3;
async function fetchWithTimeout(url, options = {}, timeoutMs = 8e3) {
  const controller = new AbortController();
  const id = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } finally {
    clearTimeout(id);
  }
}
var sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
function estimateArabicDurationMs(text) {
  const words = text.trim().split(/\s+/).filter(Boolean).length;
  return Math.max(3200, Math.round(words * 680 + 1200));
}
function getFallbackFatihaWithTiming(reciter) {
  const luhaidanTimings = [
    [0, 8930],
    [8937, 12787],
    [13020, 15068],
    [15068, 17948],
    [18300, 22509],
    [22830, 26549],
    [26910, 40530]
  ];
  const rawSurahUrl = buildMp3QuranSurahUrl(reciter.mp3QuranBaseUrl, 1);
  const proxiedSurahUrl = `/api/proxy/audio?url=${encodeURIComponent(rawSurahUrl)}`;
  let cursor = 0;
  return FALLBACK_FATIHA_VERSES.map((v, idx) => {
    const timing = reciter.id === "luhaidan" ? luhaidanTimings[idx] : void 0;
    const surahStartMs = timing ? timing[0] : cursor;
    const surahEndMs = timing ? timing[1] : cursor + v.durationMs;
    const durationMs = Math.max(1e3, surahEndMs - surahStartMs);
    const startMs = cursor;
    const endMs = startMs + durationMs;
    cursor = endMs;
    return {
      ...v,
      audioUrl: proxiedSurahUrl,
      surahAudioUrl: proxiedSurahUrl,
      surahStartMs,
      surahEndMs,
      fallbackAudioUrl: reciter.everyAyahFolder ? buildEveryAyahUrl(reciter.everyAyahFolder, 1, v.numberInSurah) : void 0,
      durationMs,
      startMs,
      endMs
    };
  });
}
var editionMemoryCache = /* @__PURE__ */ new Map();
var editionLoading = /* @__PURE__ */ new Map();
function safeEditionFileName(edition) {
  return edition.replace(/[^a-z0-9._-]/gi, "_").slice(0, 60);
}
async function readEditionFromDisk(edition) {
  try {
    const file = path.join(QURAN_CACHE_DIR, `edition_${safeEditionFileName(edition)}.json`);
    const stat = await fsp.stat(file);
    if (Date.now() - stat.mtimeMs > EDITION_TTL_MS) return null;
    const raw = JSON.parse(await fsp.readFile(file, "utf8"));
    const items = Array.isArray(raw) ? raw : raw.items;
    if (!Array.isArray(items) || items.length < 6e3) return null;
    return buildEditionMap(items);
  } catch {
    return null;
  }
}
function buildEditionMap(items) {
  const map = /* @__PURE__ */ new Map();
  for (const item of items) {
    let list = map.get(item.s);
    if (!list) {
      list = [];
      map.set(item.s, list);
    }
    list.push(item);
  }
  return map;
}
async function writeEditionToDisk(edition, items) {
  try {
    await fsp.mkdir(QURAN_CACHE_DIR, { recursive: true });
    const file = path.join(QURAN_CACHE_DIR, `edition_${safeEditionFileName(edition)}.json`);
    const tmp = `${file}.${process.pid}.tmp`;
    await fsp.writeFile(tmp, JSON.stringify({ items }), "utf8");
    await fsp.rename(tmp, file);
  } catch {
  }
}
async function fetchWholeEdition(edition) {
  let lastError = null;
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const res = await fetchWithTimeout(
        `https://api.alquran.cloud/v1/quran/${encodeURIComponent(edition)}`,
        {},
        25e3
      );
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const payload = await res.json();
      const surahs = payload.data?.surahs || [];
      if (surahs.length < 114) throw new Error("Incomplete edition");
      const items = [];
      for (const surah of surahs) {
        for (const ayah of surah.ayahs || []) {
          items.push({
            s: surah.number,
            a: ayah.numberInSurah,
            t: String(ayah.text || "").replace(/^\uFEFF/, "")
          });
        }
      }
      if (items.length < 6e3) throw new Error("Incomplete verses");
      void writeEditionToDisk(edition, items);
      return buildEditionMap(items);
    } catch (err) {
      lastError = err;
      await sleep(500 * (attempt + 1));
    }
  }
  throw lastError instanceof Error ? lastError : new Error("EDITION_FETCH_FAILED");
}
async function loadQuranEdition(edition) {
  const cached = editionMemoryCache.get(edition);
  if (cached) return cached;
  const inflight = editionLoading.get(edition);
  if (inflight) return inflight;
  const task = (async () => {
    const fromDisk = await readEditionFromDisk(edition);
    if (fromDisk) {
      editionMemoryCache.set(edition, fromDisk);
      return fromDisk;
    }
    const fetched = await fetchWholeEdition(edition);
    editionMemoryCache.set(edition, fetched);
    return fetched;
  })().finally(() => {
    editionLoading.delete(edition);
  });
  editionLoading.set(edition, task);
  return task;
}
var surahVersesCache = /* @__PURE__ */ new Map();
function versesDiskPath(reciterId, translationLang, surah) {
  const safeLang = translationLang.replace(/[^a-z0-9._-]/gi, "_");
  return path.join(QURAN_CACHE_DIR, `verses_${reciterId}_${safeLang}_${String(surah).padStart(3, "0")}.json`);
}
async function readCachedSurahVerses(reciterId, includeTranslation, translationLang, surah) {
  if (!includeTranslation) return null;
  try {
    const file = versesDiskPath(reciterId, translationLang, surah);
    const stat = await fsp.stat(file);
    if (Date.now() - stat.mtimeMs > VERSES_TTL_MS) return null;
    const parsed = JSON.parse(await fsp.readFile(file, "utf8"));
    if (!parsed?.exact || !Array.isArray(parsed.verses) || parsed.verses.length === 0) return null;
    return parsed.verses;
  } catch {
    return null;
  }
}
async function writeCachedSurahVerses(reciterId, translationLang, surah, verses) {
  try {
    await fsp.mkdir(QURAN_CACHE_DIR, { recursive: true });
    const file = versesDiskPath(reciterId, translationLang, surah);
    const tmp = `${file}.${process.pid}.tmp`;
    await fsp.writeFile(tmp, JSON.stringify({ exact: true, verses }), "utf8");
    await fsp.rename(tmp, file);
  } catch {
  }
}
function buildPlaceholderSurahVerses(surahParam, reciter, surahMeta, proxiedSurahAudioUrl) {
  let cursor = 0;
  return Array.from({ length: surahMeta.numberOfAyahs }, (_, i) => {
    const n = i + 1;
    const durationMs = 5500;
    const startMs = cursor;
    const endMs = startMs + durationMs;
    cursor = endMs;
    return {
      number: surahParam * 1e3 + n,
      numberInSurah: n,
      surahNumber: surahParam,
      surahName: surahMeta.name,
      text: `${surahMeta.name} \u2014 \u0627\u0644\u0622\u064A\u0629 \u0631\u0642\u0645 ${n} (\u062A\u0639\u0630\u0631 \u062C\u0644\u0628 \u0627\u0644\u0646\u0635 \u0627\u0644\u0643\u0627\u0645\u0644\u060C \u0623\u0639\u062F \u0627\u0644\u0645\u062D\u0627\u0648\u0644\u0629)`,
      translation: `Surah ${surahMeta.englishName}, Ayah ${n}`,
      audioUrl: proxiedSurahAudioUrl,
      surahAudioUrl: proxiedSurahAudioUrl,
      surahStartMs: startMs,
      surahEndMs: endMs,
      fallbackAudioUrl: reciter.everyAyahFolder ? buildEveryAyahUrl(reciter.everyAyahFolder, surahParam, n) : void 0,
      durationMs,
      startMs,
      endMs
    };
  });
}
async function fetchSurahTimings(reciter, surah) {
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const timingRes = await fetchWithTimeout(
        `https://www.mp3quran.net/api/v3/ayat_timing?surah=${surah}&read=${reciter.mp3QuranReadId}`,
        {},
        7e3
      );
      if (timingRes.ok) {
        const timingJson = await timingRes.json();
        const map = /* @__PURE__ */ new Map();
        let ayahZeroStart = null;
        if (Array.isArray(timingJson)) {
          for (const row of timingJson) {
            if (row.ayah === 0) {
              ayahZeroStart = Math.max(0, Number(row.start_time || 0));
            } else if (row.ayah >= 1) {
              const st = Number(row.start_time);
              const en = Number(row.end_time);
              if (Number.isFinite(st) && Number.isFinite(en) && en > st) {
                map.set(Number(row.ayah), { start: st, end: en });
              }
            }
          }
        }
        if (map.size > 0) return { timings: map, ayahZeroStart };
      }
    } catch {
    }
    await sleep(350 * (attempt + 1));
  }
  return { timings: /* @__PURE__ */ new Map(), ayahZeroStart: null };
}
async function loadFullSurahVerses(surahParam, reciterId, includeTranslation = true, rawTranslationLang = "en.sahih") {
  const safeSurah = Number.isInteger(surahParam) && surahParam >= 1 && surahParam <= 114 ? surahParam : 1;
  const surahMeta = SURAHS_CATALOG.find((s) => s.number === safeSurah) || SURAHS_CATALOG[0];
  const reciter = RECITERS.find((r) => r.id === reciterId) || RECITERS[0];
  const translationLang = /^[a-z]{2}\.[a-z0-9_-]{2,24}$/i.test(rawTranslationLang) ? rawTranslationLang : "en.sahih";
  const cacheKey = `${safeSurah}:${reciter.id}:${includeTranslation}:${translationLang}`;
  const rawSurahAudioUrl = buildMp3QuranSurahUrl(reciter.mp3QuranBaseUrl, safeSurah);
  const proxiedSurahAudioUrl = `/api/proxy/audio?url=${encodeURIComponent(rawSurahAudioUrl)}`;
  const cached = surahVersesCache.get(cacheKey);
  if (cached && Date.now() - cached.timestamp < VERSES_TTL_MS) {
    return {
      surah: surahMeta,
      reciter,
      verses: cached.data,
      surahAudioUrl: proxiedSurahAudioUrl,
      exactTiming: true
    };
  }
  const fromDisk = await readCachedSurahVerses(reciter.id, includeTranslation, translationLang, safeSurah);
  if (fromDisk) {
    surahVersesCache.set(cacheKey, { timestamp: Date.now(), data: fromDisk });
    return {
      surah: surahMeta,
      reciter,
      verses: fromDisk,
      surahAudioUrl: proxiedSurahAudioUrl,
      exactTiming: true
    };
  }
  let fullSurahVerses = null;
  let exactTiming = false;
  try {
    const [arabicEdition, translationEdition, timingData] = await Promise.all([
      loadQuranEdition("quran-uthmani"),
      includeTranslation ? loadQuranEdition(translationLang).catch(() => null) : Promise.resolve(null),
      fetchSurahTimings(reciter, safeSurah)
    ]);
    const arabicAyahs = arabicEdition.get(safeSurah) || [];
    const translationAyahs = translationEdition?.get(safeSurah) || [];
    const mp3QuranTimings = timingData.timings;
    const ayahZeroStart = timingData.ayahZeroStart;
    const useExact = mp3QuranTimings.size > 0;
    if (arabicAyahs.length > 0) {
      exactTiming = useExact;
      let timelineCursor = 0;
      let surahCursor = 0;
      fullSurahVerses = arabicAyahs.slice().sort((a, b) => a.a - b.a).map((ayah) => {
        const ayahNum = ayah.a;
        const exact = useExact ? mp3QuranTimings.get(ayahNum) : void 0;
        let surahStartMs;
        let surahEndMs;
        if (exact) {
          surahStartMs = ayahNum === 1 && ayahZeroStart !== null && ayahZeroStart < exact.start ? ayahZeroStart : exact.start;
          surahEndMs = exact.end;
          surahCursor = surahEndMs;
        } else {
          const est = estimateArabicDurationMs(ayah.t);
          surahStartMs = surahCursor;
          surahEndMs = surahCursor + est;
          surahCursor = surahEndMs;
        }
        const nextExact = useExact ? mp3QuranTimings.get(ayahNum + 1) : void 0;
        const continuousEndMs = nextExact && nextExact.start > surahEndMs && nextExact.start - surahEndMs < 2500 ? nextExact.start : surahEndMs;
        const durationMs = Math.max(800, continuousEndMs - surahStartMs);
        const startMs = timelineCursor;
        const endMs = startMs + durationMs;
        timelineCursor = endMs;
        const fallbackEveryAyah = reciter.everyAyahFolder ? buildEveryAyahUrl(reciter.everyAyahFolder, safeSurah, ayahNum) : void 0;
        const translation = translationAyahs.find((x) => x.a === ayahNum)?.t;
        return {
          number: safeSurah * 1e3 + ayahNum,
          numberInSurah: ayahNum,
          surahNumber: safeSurah,
          surahName: surahMeta.name,
          text: ayah.t,
          translation,
          audioUrl: proxiedSurahAudioUrl,
          surahAudioUrl: proxiedSurahAudioUrl,
          surahStartMs,
          surahEndMs: continuousEndMs,
          fallbackAudioUrl: fallbackEveryAyah,
          durationMs,
          startMs,
          endMs
        };
      });
    }
  } catch {
  }
  if (!fullSurahVerses) {
    fullSurahVerses = safeSurah === 1 ? getFallbackFatihaWithTiming(reciter) : buildPlaceholderSurahVerses(safeSurah, reciter, surahMeta, proxiedSurahAudioUrl);
  }
  if (fullSurahVerses && exactTiming) {
    surahVersesCache.set(cacheKey, { timestamp: Date.now(), data: fullSurahVerses });
    if (includeTranslation) void writeCachedSurahVerses(reciter.id, translationLang, safeSurah, fullSurahVerses);
  }
  return {
    surah: surahMeta,
    reciter,
    verses: fullSurahVerses,
    surahAudioUrl: proxiedSurahAudioUrl,
    exactTiming
  };
}
function sliceAndCalibrateVerses(fullSurahVerses, fromAyah, toAyah) {
  const sliced = fullSurahVerses.filter(
    (v) => v.numberInSurah >= fromAyah && v.numberInSurah <= toAyah
  );
  let offset = 0;
  return sliced.map((v) => {
    const startMs = offset;
    const endMs = offset + v.durationMs;
    offset = endMs;
    return { ...v, startMs, endMs };
  });
}
function normalizeQuranSelection(raw) {
  const src = raw && typeof raw === "object" ? raw : {};
  const modeSet = ["single", "custom", "multi", "full-mushaf"];
  const mode = modeSet.includes(src.mode) ? src.mode : "single";
  const clampSurah = (v, fallback) => {
    const n = Number(v);
    return Number.isInteger(n) && n >= 1 && n <= 114 ? n : fallback;
  };
  const surahStart = clampSurah(src.surahStart, 1);
  const surahEnd = Math.max(surahStart, clampSurah(src.surahEnd, surahStart));
  const meta = SURAHS_CATALOG.find((s) => s.number === surahStart) || SURAHS_CATALOG[0];
  const clampAyah = (v, fallback) => {
    const n = Number(v);
    return Number.isInteger(n) && n >= 1 && n <= meta.numberOfAyahs ? n : fallback;
  };
  const fromAyah = clampAyah(src.fromAyah, 1);
  const toAyah = Math.max(fromAyah, clampAyah(src.toAyah, meta.numberOfAyahs));
  const queueRaw = Array.isArray(src.queue) ? src.queue.slice(0, 200) : [];
  const queue = queueRaw.map((item) => {
    const it = item && typeof item === "object" ? item : {};
    const s = clampSurah(it.surahNumber, 0);
    if (!s) return null;
    const m = SURAHS_CATALOG.find((x) => x.number === s) || SURAHS_CATALOG[0];
    const f = Math.max(1, Math.min(m.numberOfAyahs, Math.floor(Number(it.fromAyah) || 1)));
    const t = Math.max(f, Math.min(m.numberOfAyahs, Math.floor(Number(it.toAyah) || m.numberOfAyahs)));
    return { surahNumber: s, fromAyah: f, toAyah: t };
  }).filter((x) => x !== null);
  return { mode, surahStart, surahEnd, fromAyah, toAyah, queue };
}
async function mapWithConcurrency(items, limit, fn) {
  const results = new Array(items.length);
  let next = 0;
  const worker = async () => {
    while (next < items.length) {
      const i = next;
      next += 1;
      results[i] = await fn(items[i], i);
    }
  };
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, () => worker()));
  return results;
}
async function loadFullMushafVerses(reciterId, translationLang) {
  const surahNumbers = SURAHS_CATALOG.map((s) => s.number);
  let loaded = await mapWithConcurrency(
    surahNumbers,
    6,
    (s) => loadFullSurahVerses(s, reciterId, true, translationLang)
  );
  for (let pass = 0; pass < 2; pass++) {
    const failedIdx = loaded.map((x, i) => x.exactTiming ? -1 : i).filter((i) => i >= 0);
    if (failedIdx.length === 0) break;
    await sleep(700 * (pass + 1));
    for (const idx of failedIdx) {
      loaded[idx] = await loadFullSurahVerses(surahNumbers[idx], reciterId, true, translationLang);
    }
  }
  const flat = loaded.flatMap((x) => x.verses);
  const { verses, totalDurationMs } = recalibrateQuranTimeline(flat);
  return {
    verses,
    totalDurationMs,
    exactTiming: loaded.every((x) => x.exactTiming),
    surahCount: surahNumbers.length
  };
}
async function loadQuranSelectionVerses(selection, reciterId, translationLang) {
  if (selection.mode === "single") {
    const loaded2 = await loadFullSurahVerses(selection.surahStart, reciterId, true, translationLang);
    return {
      verses: recalibrateQuranTimeline(
        sliceAndCalibrateVerses(loaded2.verses, selection.fromAyah, selection.toAyah)
      ).verses,
      exactTiming: loaded2.exactTiming
    };
  }
  if (selection.mode === "custom") {
    const queue = selection.queue.length ? selection.queue : [{ surahNumber: selection.surahStart, fromAyah: 1, toAyah: 999 }];
    const pieces = [];
    let exact = true;
    for (const item of queue) {
      const loaded2 = await loadFullSurahVerses(item.surahNumber, reciterId, true, translationLang);
      exact = exact && loaded2.exactTiming;
      const meta = loaded2.surah;
      pieces.push(
        ...sliceAndCalibrateVerses(
          loaded2.verses,
          Math.max(1, item.fromAyah),
          Math.max(item.fromAyah, Math.min(meta.numberOfAyahs, item.toAyah))
        )
      );
    }
    return { verses: recalibrateQuranTimeline(pieces).verses, exactTiming: exact };
  }
  const startS = selection.mode === "full-mushaf" ? 1 : selection.surahStart;
  const endS = selection.mode === "full-mushaf" ? 114 : selection.surahEnd;
  const surahNumbers = [];
  for (let s = startS; s <= endS; s++) surahNumbers.push(s);
  const loaded = await mapWithConcurrency(
    surahNumbers,
    6,
    (s) => loadFullSurahVerses(s, reciterId, true, translationLang)
  );
  return {
    verses: recalibrateQuranTimeline(loaded.flatMap((x) => x.verses)).verses,
    exactTiming: loaded.every((x) => x.exactTiming)
  };
}
function resolveReciter(reciterId) {
  return RECITERS.find((r) => r.id === reciterId) || RECITERS[0];
}
function sanitizeTranslationLang(raw) {
  const value = String(raw || "").trim();
  return /^[a-z]{2}\.[a-z0-9_-]{2,24}$/i.test(value) ? value : "en.sahih";
}

// src/server/quranExporter.ts
import fs from "fs";
import fsp2 from "fs/promises";
import os2 from "os";
import path2 from "path";
import crypto from "crypto";
import { spawn } from "child_process";
import ffmpegStaticPath from "ffmpeg-static";

// src/utils/exportPlanner.ts
var MAX_SUPPORTED_DURATION_MS = 48 * 60 * 60 * 1e3;
var SINGLE_FILE_MAX_MS = 30 * 60 * 1e3;
var MAX_PART_DURATION_MS = 150 * 60 * 1e3;
var OVERSIZED_PART_TARGET_MS = 45 * 60 * 1e3;
var REPEATED_PART_TARGET_MS = 30 * 60 * 1e3;
var HADITH_PART_TARGET_MS = 20 * 60 * 1e3;
var MERGED_FILE_TARGET_MS = 30 * 60 * 1e3;
var SINGLE_FILE_SAFE_BYTES = 200 * 1024 * 1024;
function padNumber(value, width) {
  return String(value).padStart(width, "0");
}
function surahEnglishName(surahNumber, fallback) {
  const meta = SURAHS_CATALOG.find((s) => s.number === surahNumber);
  return meta?.englishName || fallback;
}
var ARABIC_PART_ORDINALS = [
  "\u0627\u0644\u0623\u0648\u0644",
  "\u0627\u0644\u062B\u0627\u0646\u064A",
  "\u0627\u0644\u062B\u0627\u0644\u062B",
  "\u0627\u0644\u0631\u0627\u0628\u0639",
  "\u0627\u0644\u062E\u0627\u0645\u0633",
  "\u0627\u0644\u0633\u0627\u062F\u0633",
  "\u0627\u0644\u0633\u0627\u0628\u0639",
  "\u0627\u0644\u062B\u0627\u0645\u0646",
  "\u0627\u0644\u062A\u0627\u0633\u0639",
  "\u0627\u0644\u0639\u0627\u0634\u0631"
];
function arabicPartOrdinal(ordinal) {
  return ARABIC_PART_ORDINALS[ordinal - 1] || String(ordinal);
}
function sanitizeFilenamePart(value) {
  const cleaned = value.replace(/[\\/:*?"<>|]+/g, " ").replace(/\s+/g, " ").trim();
  return cleaned || "\u0633\u0648\u0631\u0629";
}
function surahNameWithPrefix(surahNumber, fallback) {
  const meta = SURAHS_CATALOG.find((s) => s.number === surahNumber);
  const raw = (meta?.name || fallback || "").trim();
  if (!raw) return `\u0633\u0648\u0631\u0629 ${surahNumber}`;
  return raw.startsWith("\u0633\u0648\u0631\u0629") ? raw : `\u0633\u0648\u0631\u0629 ${raw}`;
}
function quranSurahFilename(verses, suffix = "") {
  const first = verses[0];
  const last = verses[verses.length - 1];
  const firstName = surahNameWithPrefix(first.surahNumber, first.surahName);
  const lastName = surahNameWithPrefix(last.surahNumber, last.surahName);
  const base = first.surahNumber === last.surahNumber ? firstName : `${firstName} - ${lastName}`;
  return `${sanitizeFilenamePart(base)}${suffix}.mp4`;
}
function makeQuranLabel(verses) {
  const first = verses[0];
  const last = verses[verses.length - 1];
  if (first.surahNumber === last.surahNumber) {
    const english = surahEnglishName(first.surahNumber, first.surahName);
    return { label: first.surahName, labelEn: english };
  }
  const englishFirst = surahEnglishName(first.surahNumber, first.surahName);
  const englishLast = surahEnglishName(last.surahNumber, last.surahName);
  return {
    label: `${first.surahName} \u2013 ${last.surahName}`,
    labelEn: `${englishFirst} \u2013 ${englishLast}`
  };
}
function buildSingleFilePart(startMs, endMs, label, labelEn, filename, surahNumber) {
  return { index: 0, startMs, endMs, label, labelEn, filename, surahNumber };
}
function splitVersesGroupIntoBalancedParts(verses, startMs, endMs) {
  const durationMs = Math.max(1, endMs - startMs);
  const partCount = Math.max(2, Math.ceil(durationMs / OVERSIZED_PART_TARGET_MS));
  const targetMs = durationMs / partCount;
  const groups = [];
  let current = [];
  let currentStart = startMs;
  for (let i = 0; i < verses.length; i++) {
    const v = verses[i];
    const elapsed = v.startMs - currentStart;
    const remainingVerses = verses.length - i;
    if (current.length > 0 && elapsed >= targetMs && remainingVerses > 0) {
      const prev = current[current.length - 1];
      groups.push({ startMs: currentStart, endMs: prev.endMs, verses: current });
      current = [];
      currentStart = v.startMs;
    }
    current.push(v);
  }
  if (current.length > 0) {
    const prev = current[current.length - 1];
    groups.push({ startMs: currentStart, endMs: prev.endMs, verses: current });
  }
  return groups;
}
function planRepeatedQuranParts(verses, totalDurationMs) {
  const cycleMs = verses[verses.length - 1].endMs;
  if (cycleMs <= 0) return [];
  const virtual = [];
  for (let cycle = 0; cycle * cycleMs < totalDurationMs; cycle++) {
    const offset = cycle * cycleMs;
    for (const v of verses) {
      const s = offset + v.startMs;
      if (s >= totalDurationMs) break;
      const e = Math.min(totalDurationMs, offset + v.endMs);
      if (e > s) virtual.push({ startMs: s, endMs: e, surahNumber: v.surahNumber });
    }
  }
  if (virtual.length === 0) return [];
  const rawParts = [];
  let partStart = 0;
  let lastEnd = 0;
  for (let i = 0; i < virtual.length; i++) {
    const item = virtual[i];
    if (item.endMs - partStart > REPEATED_PART_TARGET_MS && lastEnd > partStart) {
      rawParts.push({ startMs: partStart, endMs: lastEnd });
      partStart = item.startMs;
    }
    lastEnd = item.endMs;
  }
  if (lastEnd > partStart) rawParts.push({ startMs: partStart, endMs: lastEnd });
  const count = rawParts.length;
  return rawParts.map((part, idx) => ({
    index: idx,
    startMs: part.startMs,
    endMs: part.endMs,
    label: count > 1 ? `\u0627\u0644\u062C\u0632\u0621 ${idx + 1} \u0645\u0646 ${count}` : "\u062A\u0644\u0627\u0648\u0629 \u0645\u0643\u0631\u0631\u0629",
    labelEn: count > 1 ? `Part ${idx + 1} of ${count}` : "Repeated recitation",
    filename: count > 1 ? `\u062A\u0644\u0627\u0648\u0629 \u0645\u0643\u0631\u0631\u0629 - \u0627\u0644\u062C\u0632\u0621 ${arabicPartOrdinal(idx + 1)}.mp4` : "\u062A\u0644\u0627\u0648\u0629 \u0645\u0643\u0631\u0631\u0629.mp4"
  }));
}
function planQuranParts(verses, totalDurationMs) {
  if (verses.length === 0) return [];
  const cycleMs = verses[verses.length - 1].endMs;
  const firstVerse = verses[0];
  const lastVerse = verses[verses.length - 1];
  if (totalDurationMs <= SINGLE_FILE_MAX_MS) {
    const { label, labelEn } = makeQuranLabel(verses);
    const filename = quranSurahFilename(verses);
    return [
      buildSingleFilePart(0, totalDurationMs, label, labelEn, filename, firstVerse.surahNumber)
    ];
  }
  const toDurationMs = Math.max(0, cycleMs || lastVerse.endMs);
  if (totalDurationMs > toDurationMs + 50) {
    const repeated = planRepeatedQuranParts(verses, totalDurationMs);
    if (repeated.length > 0) return repeated;
  }
  const groups = [];
  for (const v of verses) {
    const lastGroup = groups[groups.length - 1];
    if (lastGroup && lastGroup[0].surahNumber === v.surahNumber) {
      lastGroup.push(v);
    } else {
      groups.push([v]);
    }
  }
  const rawParts = [];
  for (const group of groups) {
    const groupStart = group[0].startMs;
    const groupEnd = group[group.length - 1].endMs;
    const duration = groupEnd - groupStart;
    if (duration > MAX_PART_DURATION_MS) {
      const split = splitVersesGroupIntoBalancedParts(group, groupStart, groupEnd);
      split.forEach((piece, idx) => {
        rawParts.push({
          startMs: piece.startMs,
          endMs: piece.endMs,
          verses: piece.verses,
          partOrdinal: idx + 1,
          partTotal: split.length
        });
      });
    } else {
      rawParts.push({ startMs: groupStart, endMs: groupEnd, verses: group });
    }
  }
  const usedFilenames = /* @__PURE__ */ new Set();
  return rawParts.map((raw, idx) => {
    const first = raw.verses[0];
    const isSplitSurah = Boolean(raw.partTotal && raw.partTotal > 1);
    const english = surahEnglishName(first.surahNumber, first.surahName);
    let label = first.surahName;
    let labelEn = english;
    let filename = quranSurahFilename(raw.verses);
    if (isSplitSurah) {
      const partOrdinal = raw.partOrdinal;
      label = `${first.surahName} \u2014 \u0627\u0644\u062C\u0632\u0621 ${partOrdinal} \u0645\u0646 ${raw.partTotal}`;
      labelEn = `${english} \u2014 Part ${partOrdinal} of ${raw.partTotal}`;
      filename = quranSurahFilename(raw.verses, ` - \u0627\u0644\u062C\u0632\u0621 ${arabicPartOrdinal(partOrdinal)}`);
    }
    let unique = filename;
    let dup = 2;
    while (usedFilenames.has(unique)) {
      unique = filename.replace(/\.mp4$/, `-${dup}.mp4`);
      dup += 1;
    }
    usedFilenames.add(unique);
    return {
      index: idx,
      startMs: raw.startMs,
      endMs: raw.endMs,
      label,
      labelEn,
      filename: unique,
      surahNumber: first.surahNumber
    };
  });
}
function planHadithParts(hadithSlides, totalDurationMs) {
  if (totalDurationMs <= SINGLE_FILE_MAX_MS || hadithSlides.length === 0) {
    return [
      buildSingleFilePart(0, totalDurationMs, "\u0641\u064A\u062F\u064A\u0648 \u0627\u0644\u062D\u062F\u064A\u062B", "Hadith video", "hadith-video.mp4")
    ];
  }
  const rawParts = [];
  let partStart = 0;
  let lastEnd = 0;
  for (const slide of hadithSlides) {
    if (slide.endMs - partStart > HADITH_PART_TARGET_MS && lastEnd > partStart) {
      rawParts.push({ startMs: partStart, endMs: lastEnd });
      partStart = slide.startMs;
    }
    lastEnd = slide.endMs;
  }
  if (lastEnd > partStart) rawParts.push({ startMs: partStart, endMs: lastEnd });
  const count = rawParts.length;
  return rawParts.map((part, idx) => ({
    index: idx,
    startMs: part.startMs,
    endMs: part.endMs,
    label: count > 1 ? `\u0627\u0644\u0623\u062D\u0627\u062F\u064A\u062B \u2014 \u0627\u0644\u062C\u0632\u0621 ${idx + 1} \u0645\u0646 ${count}` : "\u0641\u064A\u062F\u064A\u0648 \u0627\u0644\u062D\u062F\u064A\u062B",
    labelEn: count > 1 ? `Hadiths \u2014 Part ${idx + 1} of ${count}` : "Hadith video",
    filename: `hadith-part-${padNumber(idx + 1, 2)}.mp4`
  }));
}
function planExportParts(input) {
  const total = Math.max(1e3, Math.min(Math.round(input.totalDurationMs), MAX_SUPPORTED_DURATION_MS));
  const parts = input.mode === "quran" ? planQuranParts(input.verses, total) : planHadithParts(input.hadithSlides, total);
  return parts.length > 0 ? parts : [
    buildSingleFilePart(
      0,
      total,
      input.mode === "quran" ? "\u062A\u0644\u0627\u0648\u0629" : "\u0641\u064A\u062F\u064A\u0648 \u0627\u0644\u062D\u062F\u064A\u062B",
      input.mode === "quran" ? "Recitation" : "Hadith video",
      input.mode === "quran" ? "quran-video.mp4" : "hadith-video.mp4"
    )
  ];
}
function planExportGroups(parts, layout) {
  if (parts.length === 0) return [];
  const toGroup = (groupParts, index, filename, label, labelEn) => {
    const first = groupParts[0];
    const last = groupParts[groupParts.length - 1];
    return {
      index,
      startMs: first.startMs,
      endMs: last.endMs,
      durationMs: Math.max(0, last.endMs - first.startMs),
      label,
      labelEn,
      filename,
      parts: groupParts
    };
  };
  if (layout === "separate" || parts.length === 1) {
    return parts.map(
      (part, idx) => toGroup([part], idx, part.filename, part.label, part.labelEn)
    );
  }
  if (layout === "single") {
    const first = parts[0];
    const last = parts[parts.length - 1];
    const surahNumbers = parts.map((p) => p.surahNumber).filter((n) => typeof n === "number");
    const uniqueSurahs = Array.from(new Set(surahNumbers));
    const isFullMushaf = uniqueSurahs.length === 114 && uniqueSurahs.every((n, i) => n === i + 1);
    const isMultiSurah = parts.length > 1;
    const label = isFullMushaf ? "\u0627\u0644\u0645\u0635\u062D\u0641 \u0627\u0644\u0643\u0627\u0645\u0644" : isMultiSurah ? `${first.label} \u2013 ${last.label}` : first.label;
    const labelEn = isFullMushaf ? "Full Mushaf" : isMultiSurah ? `${first.labelEn} \u2013 ${last.labelEn}` : first.labelEn;
    let filename = first.filename;
    if (isFullMushaf) {
      filename = "\u0627\u0644\u0645\u0635\u062D\u0641 \u0627\u0644\u0643\u0627\u0645\u0644.mp4";
    } else if (isMultiSurah) {
      const from = surahNameWithPrefix(first.surahNumber ?? 0, first.label);
      const to = surahNameWithPrefix(last.surahNumber ?? 0, last.label);
      filename = `${sanitizeFilenamePart(`${from} \u0625\u0644\u0649 ${to}`)} - \u0641\u064A\u062F\u064A\u0648 \u0643\u0627\u0645\u0644.mp4`;
    }
    return [toGroup(parts, 0, filename, label, labelEn)];
  }
  const rawGroups = [];
  let current = [];
  let currentStart = 0;
  for (const part of parts) {
    const duration = Math.max(0, part.endMs - part.startMs);
    if (current.length === 0) {
      current = [part];
      currentStart = part.startMs;
      if (duration >= MERGED_FILE_TARGET_MS) {
        rawGroups.push(current);
        current = [];
      }
      continue;
    }
    const currentEnd = current[current.length - 1].endMs;
    if (currentEnd - currentStart + duration > MERGED_FILE_TARGET_MS) {
      rawGroups.push(current);
      current = [part];
      currentStart = part.startMs;
      if (duration >= MERGED_FILE_TARGET_MS) {
        rawGroups.push(current);
        current = [];
      }
    } else {
      current.push(part);
    }
  }
  if (current.length > 0) rawGroups.push(current);
  const usedFilenames = /* @__PURE__ */ new Set();
  const makeUniqueFilename = (base) => {
    let unique = base;
    let dup = 2;
    while (usedFilenames.has(unique)) {
      unique = base.replace(/\.mp4$/, ` - ${dup}.mp4`);
      dup += 1;
    }
    usedFilenames.add(unique);
    return unique;
  };
  return rawGroups.map((groupParts, idx) => {
    const first = groupParts[0];
    const last = groupParts[groupParts.length - 1];
    let baseFilename;
    if (groupParts.length === 1) {
      baseFilename = first.filename;
    } else {
      const surahNumbers = groupParts.map((p) => p.surahNumber).filter((n) => typeof n === "number");
      baseFilename = surahNumbers.length === groupParts.length ? `${sanitizeFilenamePart(
        `${surahNameWithPrefix(surahNumbers[0], first.label)} - ${surahNameWithPrefix(
          surahNumbers[surahNumbers.length - 1],
          last.label
        )}`
      )}.mp4` : `${sanitizeFilenamePart(`${first.label} - ${last.label}`)}.mp4`;
    }
    return toGroup(
      groupParts,
      idx,
      makeUniqueFilename(baseFilename),
      `${first.label} \u2013 ${last.label}`,
      `${first.labelEn} \u2013 ${last.labelEn}`
    );
  });
}
function getResolutionDimensions(aspectRatio, quality = "1080p") {
  const scale = quality === "720p" ? 2 / 3 : 1;
  switch (aspectRatio) {
    case "9:16":
      return {
        width: Math.round(1080 * scale),
        height: Math.round(1920 * scale),
        label: "\u0637\u0648\u0644\u064A 9:16",
        platformHint: "TikTok \xB7 Reels \xB7 Shorts"
      };
    case "1:1":
      return {
        width: Math.round(1080 * scale),
        height: Math.round(1080 * scale),
        label: "\u0645\u0631\u0628\u0639 1:1",
        platformHint: "Instagram \xB7 \u0645\u0646\u0634\u0648\u0631\u0627\u062A \u0627\u0644\u062A\u0648\u0627\u0635\u0644"
      };
    case "4:5":
      return {
        width: Math.round(1080 * scale),
        height: Math.round(1350 * scale),
        label: "\u0639\u0645\u0648\u062F\u064A \u0625\u0646\u0633\u062A\u063A\u0631\u0627\u0645 4:5",
        platformHint: "Instagram Feed \xB7 Facebook"
      };
    case "3:4":
      return {
        width: Math.round(1080 * scale),
        height: Math.round(1440 * scale),
        label: "\u0628\u0637\u0627\u0642\u0629 \u0637\u0648\u0644\u064A\u0629 3:4",
        platformHint: "\u0645\u0646\u0634\u0648\u0631\u0627\u062A \u0639\u0645\u0648\u062F\u064A\u0629 \xB7 X \xB7 WhatsApp"
      };
    case "4:3":
      return {
        width: Math.round(1440 * scale),
        height: Math.round(1080 * scale),
        label: "\u0643\u0644\u0627\u0633\u064A\u0643\u064A \u0639\u0631\u0636\u064A 4:3",
        platformHint: "\u0639\u0631\u0648\u0636 \xB7 \u0634\u0627\u0634\u0627\u062A \u0643\u0644\u0627\u0633\u064A\u0643\u064A\u0629"
      };
    case "21:9":
      return {
        width: Math.round(2560 * scale),
        height: Math.round(1080 * scale),
        label: "\u0633\u064A\u0646\u0645\u0627\u0626\u064A \u0639\u0631\u064A\u0636 21:9",
        platformHint: "YouTube Cinema \xB7 \u0634\u0627\u0634\u0627\u062A \u0639\u0631\u064A\u0636\u0629"
      };
    case "2:3":
      return {
        width: Math.round(1080 * scale),
        height: Math.round(1620 * scale),
        label: "\u0628\u0648\u0633\u062A\u0631 2:3",
        platformHint: "Pinterest \xB7 \u0645\u0646\u0634\u0648\u0631\u0627\u062A \u0637\u0648\u064A\u0644\u0629"
      };
    case "16:9":
    default:
      return {
        width: Math.round(1920 * scale),
        height: Math.round(1080 * scale),
        label: "\u0639\u0631\u0636\u064A 16:9",
        platformHint: "YouTube \xB7 \u0627\u0644\u0634\u0627\u0634\u0627\u062A \u0627\u0644\u0643\u0628\u064A\u0631\u0629"
      };
  }
}
function calculateEtaSeconds(percent, elapsedMs) {
  if (percent <= 1 || elapsedMs <= 200) return null;
  if (percent >= 100) return 0;
  const totalEstimatedMs = elapsedMs / percent * 100;
  const remainingMs = Math.max(0, totalEstimatedMs - elapsedMs);
  return Math.ceil(remainingMs / 1e3);
}

// src/utils/canvasRenderer.ts
function drawCoverImage(ctx, source, srcW, srcH, destW, destH, zoomScale = 1, panX = 0, panY = 0) {
  if (!srcW || !srcH) return;
  const srcRatio = srcW / srcH;
  const destRatio = destW / destH;
  let drawW = destW;
  let drawH = destH;
  if (srcRatio > destRatio) {
    drawH = destH * zoomScale;
    drawW = drawH * srcRatio;
  } else {
    drawW = destW * zoomScale;
    drawH = drawW / srcRatio;
  }
  const dx = (destW - drawW) / 2 + panX;
  const dy = (destH - drawH) / 2 + panY;
  ctx.drawImage(source, dx, dy, drawW, drawH);
}
function drawProceduralAtmosphericLayer(ctx, width, height, assetUrl, timeSec) {
  const kind = assetUrl.replace("procedural://", "");
  if (kind === "rain-forest" || kind === "waterfall-mist") {
    ctx.save();
    ctx.strokeStyle = "rgba(220, 235, 225, 0.22)";
    ctx.lineWidth = Math.max(1, width * 12e-4);
    const count = 85;
    for (let i = 0; i < count; i++) {
      const seed = (i * 9301 + 49297) % 233280;
      const rx = seed / 233280 * width;
      const speed = 0.65 + i % 5 * 0.14;
      const ry = ((i * 0.137 + timeSec * speed) % 1.2 - 0.1) * height;
      const len = height * (0.025 + i % 3 * 0.012);
      ctx.beginPath();
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx - len * 0.18, ry + len);
      ctx.stroke();
    }
    const mistGrad = ctx.createLinearGradient(0, height * 0.62, 0, height);
    const pulse = 0.12 + 0.06 * Math.sin(timeSec * 0.5);
    mistGrad.addColorStop(0, "rgba(180, 200, 188, 0)");
    mistGrad.addColorStop(1, `rgba(18, 28, 22, ${pulse + 0.25})`);
    ctx.fillStyle = mistGrad;
    ctx.fillRect(0, height * 0.6, width, height * 0.4);
    ctx.restore();
    return;
  }
  if (kind === "night-stars") {
    ctx.save();
    for (let i = 0; i < 65; i++) {
      const sx = (i * 173 + 31) % 997 / 997 * width;
      const sy = (i * 313 + 79) % 991 / 991 * height * 0.72;
      const twinkle = 0.25 + 0.65 * Math.abs(Math.sin(timeSec * (0.8 + i % 4 * 0.35) + i));
      const radius = Math.max(1, width * (1e-3 + i % 3 * 5e-4));
      ctx.fillStyle = `rgba(248, 236, 200, ${twinkle.toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(sx, sy, radius, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    return;
  }
  if (kind === "ocean-twilight") {
    ctx.save();
    for (let i = 0; i < 18; i++) {
      const y = height * (0.56 + i * 0.023);
      const waveOffset = Math.sin(timeSec * 1.1 + i * 0.7) * width * 0.03;
      const w = width * (0.18 + i % 4 * 0.05);
      const x = width * 0.5 - w / 2 + waveOffset;
      const alpha = 0.08 + 0.06 * Math.sin(timeSec * 1.4 + i);
      ctx.fillStyle = `rgba(218, 178, 108, ${alpha.toFixed(3)})`;
      ctx.fillRect(x, y, w, Math.max(1.5, height * 2e-3));
    }
    ctx.restore();
    return;
  }
  ctx.save();
  const driftX = timeSec * 12 % (width * 0.4) - width * 0.2;
  const veil = ctx.createRadialGradient(
    width * 0.5 + driftX,
    height * 0.38,
    width * 0.05,
    width * 0.5 + driftX,
    height * 0.38,
    width * 0.65
  );
  veil.addColorStop(0, "rgba(244, 232, 205, 0.12)");
  veil.addColorStop(1, "rgba(244, 232, 205, 0)");
  ctx.fillStyle = veil;
  ctx.fillRect(0, 0, width, height);
  ctx.restore();
}
function wrapTextLines(ctx, text, maxWidth) {
  const words = text.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];
  const lines = [];
  let currentLine = words[0];
  for (let i = 1; i < words.length; i++) {
    const candidate = `${currentLine} ${words[i]}`;
    if (ctx.measureText(candidate).width <= maxWidth) {
      currentLine = candidate;
    } else {
      lines.push(currentLine);
      currentLine = words[i];
    }
  }
  lines.push(currentLine);
  return lines;
}
function renderStudioFrame(input) {
  const {
    ctx,
    width,
    height,
    timeMs,
    localBgSec,
    mode,
    verse,
    hadithSlide,
    style,
    backgroundAsset,
    bgImageElement,
    bgVideoElement,
    crossfadeAlpha = 0,
    reciterName,
    translationDir = "ltr"
  } = input;
  ctx.save();
  ctx.clearRect(0, 0, width, height);
  const fallbackGrad = ctx.createLinearGradient(0, 0, 0, height);
  fallbackGrad.addColorStop(0, "#16241E");
  fallbackGrad.addColorStop(0.5, "#1F3129");
  fallbackGrad.addColorStop(1, "#121C17");
  ctx.fillStyle = fallbackGrad;
  ctx.fillRect(0, 0, width, height);
  const kbProgress = 0.5 - 0.5 * Math.cos(localBgSec / 25 * Math.PI * 2);
  const kbScale = 1 + kbProgress * 0.09;
  const kbPanX = Math.sin(localBgSec * 0.12) * width * 0.015;
  const kbPanY = Math.cos(localBgSec * 0.09) * height * 0.012;
  if (bgVideoElement && bgVideoElement.readyState >= 2 && bgVideoElement.videoWidth > 0 && backgroundAsset?.type === "video" && !backgroundAsset.url.startsWith("procedural://")) {
    drawCoverImage(
      ctx,
      bgVideoElement,
      bgVideoElement.videoWidth,
      bgVideoElement.videoHeight,
      width,
      height,
      1.01
    );
  } else if (bgImageElement && bgImageElement.complete && bgImageElement.naturalWidth > 0) {
    const isKenBurns = backgroundAsset?.type === "image" || backgroundAsset?.url.startsWith("procedural://");
    drawCoverImage(
      ctx,
      bgImageElement,
      bgImageElement.naturalWidth,
      bgImageElement.naturalHeight,
      width,
      height,
      isKenBurns ? kbScale : 1.02,
      isKenBurns ? kbPanX : 0,
      isKenBurns ? kbPanY : 0
    );
  }
  if (backgroundAsset?.url.startsWith("procedural://")) {
    drawProceduralAtmosphericLayer(ctx, width, height, backgroundAsset.url, timeMs / 1e3);
  }
  if (crossfadeAlpha > 0) {
    ctx.fillStyle = `rgba(10, 14, 12, ${(crossfadeAlpha * 0.45).toFixed(3)})`;
    ctx.fillRect(0, 0, width, height);
  }
  const darkness = Math.max(0, Math.min(80, style.overlayDarkness)) / 100;
  if (darkness > 0) {
    ctx.fillStyle = `rgba(6, 9, 8, ${darkness.toFixed(2)})`;
    ctx.fillRect(0, 0, width, height);
  }
  const vignette = ctx.createRadialGradient(
    width / 2,
    height / 2,
    Math.min(width, height) * 0.25,
    width / 2,
    height / 2,
    Math.max(width, height) * 0.78
  );
  vignette.addColorStop(0, "rgba(0,0,0,0)");
  vignette.addColorStop(1, "rgba(0,0,0,0.24)");
  ctx.fillStyle = vignette;
  ctx.fillRect(0, 0, width, height);
  const metaColor = style.metaTextColor || "#E7C873";
  const transColor = style.translationColor || "#F0EBE0";
  const isDarkColor = (hex) => {
    const clean = hex.replace("#", "");
    if (clean.length !== 6) return false;
    const r = parseInt(clean.slice(0, 2), 16);
    const g = parseInt(clean.slice(2, 4), 16);
    const b = parseInt(clean.slice(4, 6), 16);
    return (r * 299 + g * 587 + b * 114) / 1e3 < 90;
  };
  const mainIsDark = isDarkColor(style.textColor || "#FFFFFF");
  const metaIsDark = isDarkColor(metaColor);
  if (style.showCornerMeta || style.showReciterName && reciterName) {
    const padX = width * 0.055;
    const padY = height * 0.05;
    const metaSize = Math.round(Math.min(width, height) * 0.025);
    ctx.save();
    ctx.textBaseline = "top";
    ctx.font = `600 ${metaSize}px "Cairo", sans-serif`;
    ctx.shadowColor = metaIsDark ? "rgba(255, 255, 255, 0.72)" : "rgba(0, 0, 0, 0.8)";
    ctx.shadowBlur = 10;
    ctx.fillStyle = metaColor;
    if (style.showCornerMeta) {
      let cornerText = "";
      if (mode === "quran" && verse) {
        cornerText = `${verse.surahName} \xB7 \u0627\u0644\u0622\u064A\u0629 ${verse.numberInSurah}`;
      } else if (mode === "hadith" && hadithSlide) {
        cornerText = hadithSlide.kind === "separator" ? hadithSlide.bookName : `${hadithSlide.bookName} \xB7 ${hadithSlide.slideIndex + 1} / ${hadithSlide.totalSlidesForHadith}`;
      }
      if (cornerText) {
        ctx.direction = "rtl";
        ctx.textAlign = "right";
        ctx.fillText(cornerText, width - padX, padY);
      }
    }
    if (style.showReciterName && reciterName) {
      ctx.direction = "rtl";
      ctx.textAlign = "left";
      ctx.font = `600 ${Math.max(14, Math.round(metaSize * 0.92))}px "Cairo", sans-serif`;
      const label = mode === "quran" ? `\u0627\u0644\u0642\u0627\u0631\u0626: ${reciterName}` : `\u0627\u0644\u0631\u0627\u0648\u064A: ${reciterName}`;
      ctx.fillText(label, padX, padY);
    }
    ctx.restore();
  }
  if (mode === "hadith" && hadithSlide?.kind === "separator") {
    const scaleFactor2 = Math.min(width, height) / 1080;
    const titleSize = Math.round(Math.max(40, style.fontSize * 1.38) * scaleFactor2 * 1.18);
    const subtitleSize = Math.max(18, Math.round(titleSize * 0.36));
    const badgeSize = Math.max(15, Math.round(titleSize * 0.25));
    const centerX = width / 2;
    const centerY = height / 2;
    const lineHalfW = Math.min(width * 0.28, titleSize * 3.4);
    ctx.save();
    const cardGrad = ctx.createRadialGradient(
      centerX,
      centerY,
      Math.min(width, height) * 0.05,
      centerX,
      centerY,
      Math.min(width, height) * 0.56
    );
    cardGrad.addColorStop(0, "rgba(8, 22, 16, 0.72)");
    cardGrad.addColorStop(1, "rgba(8, 17, 13, 0.0)");
    ctx.fillStyle = cardGrad;
    ctx.fillRect(0, 0, width, height);
    const drawOrnamentLine = (y) => {
      ctx.save();
      const grad = ctx.createLinearGradient(centerX - lineHalfW, y, centerX + lineHalfW, y);
      grad.addColorStop(0, "rgba(212, 175, 55, 0)");
      grad.addColorStop(0.35, "rgba(231, 200, 115, 0.85)");
      grad.addColorStop(0.5, "rgba(231, 200, 115, 1)");
      grad.addColorStop(0.65, "rgba(231, 200, 115, 0.85)");
      grad.addColorStop(1, "rgba(212, 175, 55, 0)");
      ctx.strokeStyle = grad;
      ctx.lineWidth = Math.max(1.5, 2.5 * scaleFactor2);
      ctx.beginPath();
      ctx.moveTo(centerX - lineHalfW, y);
      ctx.lineTo(centerX + lineHalfW, y);
      ctx.stroke();
      const d = Math.max(5, 7 * scaleFactor2);
      ctx.fillStyle = metaColor;
      ctx.beginPath();
      ctx.moveTo(centerX, y - d);
      ctx.lineTo(centerX + d, y);
      ctx.lineTo(centerX, y + d);
      ctx.lineTo(centerX - d, y);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    };
    const topLineY = centerY - titleSize * 1.15;
    const bottomLineY = centerY + titleSize * 0.92;
    drawOrnamentLine(topLineY);
    drawOrnamentLine(bottomLineY);
    ctx.direction = "rtl";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = `600 ${badgeSize}px "Cairo", sans-serif`;
    ctx.fillStyle = "#66D1B0";
    ctx.shadowColor = "rgba(0, 0, 0, 0.85)";
    ctx.shadowBlur = 10;
    const badgeLabel = hadithSlide.separatorOrdinal === 1 ? "\u2726  \u062D\u062F\u064A\u062B \u0646\u0628\u0648\u064A \u0634\u0631\u064A\u0641  \u2726" : "\u2726  \u0627\u0644\u062D\u062F\u064A\u062B \u0627\u0644\u062A\u0627\u0644\u064A  \u2726";
    ctx.fillText(badgeLabel, centerX, topLineY - badgeSize * 1.6);
    ctx.font = `700 ${titleSize}px "Amiri", "${style.fontFamily}", serif`;
    ctx.fillStyle = metaColor;
    ctx.shadowColor = metaIsDark ? "rgba(255,255,255,0.75)" : "rgba(0, 0, 0, 0.92)";
    ctx.shadowBlur = Math.round(22 * scaleFactor2);
    ctx.fillText(hadithSlide.text, centerX, centerY - titleSize * 0.08);
    if (hadithSlide.hadithTitle) {
      ctx.font = `500 ${subtitleSize}px "Cairo", sans-serif`;
      ctx.fillStyle = style.textColor || "#F4F1EA";
      ctx.shadowColor = mainIsDark ? "rgba(255,255,255,0.72)" : "rgba(0, 0, 0, 0.88)";
      ctx.shadowBlur = 10;
      const subLines2 = wrapTextLines(ctx, hadithSlide.hadithTitle, width * 0.72).slice(0, 2);
      const subY0 = bottomLineY + subtitleSize * 1.65;
      for (let i = 0; i < subLines2.length; i++) {
        ctx.fillText(subLines2[i], centerX, subY0 + i * Math.round(subtitleSize * 1.45));
      }
    }
    ctx.restore();
    ctx.restore();
    return;
  }
  const mainText = mode === "quran" ? verse?.text || "\u0628\u0650\u0633\u0652\u0645\u0650 \u0671\u0644\u0644\u064E\u0651\u0647\u0650 \u0671\u0644\u0631\u064E\u0651\u062D\u0652\u0645\u064E\u0640\u0670\u0646\u0650 \u0671\u0644\u0631\u064E\u0651\u062D\u0650\u064A\u0645\u0650" : hadithSlide?.text || "\u0627\u062E\u062A\u0631 \u062D\u062F\u064A\u062B\u0627\u064B \u0645\u0646 \u0627\u0644\u0645\u0643\u062A\u0628\u0629 \u0644\u0644\u0628\u062F\u0621";
  const scaleFactor = Math.min(width, height) / 1080;
  const computedFontSize = Math.round(style.fontSize * scaleFactor * 1.18);
  const lineHeight = Math.round(computedFontSize * 1.72);
  const maxTextWidth = width * 0.84;
  ctx.save();
  ctx.direction = "rtl";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = `400 ${computedFontSize}px "${style.fontFamily}", "Amiri", serif`;
  const lines = wrapTextLines(ctx, mainText, maxTextWidth);
  let subLines = [];
  const subFontSize = Math.max(18, Math.round(computedFontSize * 0.44));
  const subLineHeight = Math.round(subFontSize * 1.5);
  if (mode === "quran" && style.showTranslation && verse?.translation) {
    ctx.font = `400 ${subFontSize}px "Cairo", sans-serif`;
    subLines = wrapTextLines(ctx, verse.translation, width * 0.78);
  } else if (mode === "hadith" && hadithSlide) {
    ctx.font = `500 ${subFontSize}px "Cairo", sans-serif`;
    subLines = [`\u0631\u0648\u0627\u0647 ${hadithSlide.narrator} \xB7 ${hadithSlide.grade}`];
  }
  ctx.font = `400 ${computedFontSize}px "${style.fontFamily}", "Amiri", serif`;
  const totalMainHeight = lines.length * lineHeight;
  const totalSubHeight = subLines.length > 0 ? subLines.length * subLineHeight + subFontSize * 0.9 : 0;
  const totalBlockHeight = totalMainHeight + totalSubHeight;
  let startY = height / 2 - totalBlockHeight / 2 + lineHeight / 2;
  if (style.position === "top") {
    startY = height * 0.16 + lineHeight / 2;
  } else if (style.position === "bottom") {
    startY = height * 0.84 - totalBlockHeight + lineHeight / 2;
  }
  for (let i = 0; i < lines.length; i++) {
    const y = startY + i * lineHeight;
    if (style.shadowEnabled) {
      ctx.shadowColor = mainIsDark ? "rgba(255, 255, 255, 0.75)" : "rgba(0, 0, 0, 0.92)";
      ctx.shadowBlur = Math.round(16 * scaleFactor);
      ctx.shadowOffsetX = 0;
      ctx.shadowOffsetY = Math.round(2 * scaleFactor);
    } else {
      ctx.shadowColor = "transparent";
      ctx.shadowBlur = 0;
    }
    if (style.strokeEnabled) {
      ctx.lineWidth = Math.max(2, Math.round(3.5 * scaleFactor));
      ctx.strokeStyle = mainIsDark ? "rgba(255, 255, 255, 0.9)" : "rgba(8, 10, 9, 0.88)";
      ctx.lineJoin = "round";
      ctx.strokeText(lines[i], width / 2, y);
    }
    ctx.fillStyle = style.textColor;
    ctx.fillText(lines[i], width / 2, y);
  }
  if (mode === "quran" && verse) {
    const ayahBadgeY = startY + lines.length * lineHeight - lineHeight * 0.12;
    const badgeFontSize = Math.max(16, Math.round(computedFontSize * 0.42));
    ctx.save();
    ctx.shadowColor = metaIsDark ? "rgba(255,255,255,0.7)" : "rgba(0,0,0,0.75)";
    ctx.shadowBlur = 6;
    ctx.fillStyle = metaColor;
    ctx.font = `600 ${badgeFontSize}px "Amiri", serif`;
    ctx.fillText(`\uFD3F ${verse.numberInSurah} \uFD3E`, width / 2, ayahBadgeY);
    ctx.restore();
  }
  if (subLines.length > 0) {
    const transIsDark = isDarkColor(transColor);
    ctx.save();
    ctx.direction = mode === "quran" ? translationDir : "rtl";
    ctx.font = `500 ${subFontSize}px "Cairo", sans-serif`;
    ctx.fillStyle = transColor;
    ctx.shadowColor = transIsDark ? "rgba(255, 255, 255, 0.72)" : "rgba(0, 0, 0, 0.88)";
    ctx.shadowBlur = 8;
    const subOffset = mode === "quran" ? lineHeight * 0.55 : lineHeight * 0.35;
    const subStartY = startY + lines.length * lineHeight + subOffset;
    for (let i = 0; i < subLines.length; i++) {
      ctx.fillText(subLines[i], width / 2, subStartY + i * subLineHeight);
    }
    ctx.restore();
  }
  ctx.restore();
  ctx.restore();
}

// src/utils/i18n.ts
var QURAN_TRANSLATION_OPTIONS = [
  { edition: "en.sahih", label: "English (Saheeh International)", dir: "ltr" },
  { edition: "ur.jalandhry", label: "\u0627\u0631\u062F\u0648 (\u062C\u0627\u0644\u0646\u062F\u06BE\u0631\u06CC)", dir: "rtl" },
  { edition: "es.cortes", label: "Espa\xF1ol (Julio Cort\xE9s)", dir: "ltr" },
  { edition: "fr.hamidullah", label: "Fran\xE7ais (Hamidullah)", dir: "ltr" },
  { edition: "tr.diyanet", label: "T\xFCrk\xE7e (Diyanet)", dir: "ltr" },
  { edition: "id.indonesian", label: "Bahasa Indonesia", dir: "ltr" },
  { edition: "de.bubenheim", label: "Deutsch (Bubenheim)", dir: "ltr" },
  { edition: "ru.kuliev", label: "\u0420\u0443\u0441\u0441\u043A\u0438\u0439 (\u041A\u0443\u043B\u0438\u0435\u0432)", dir: "ltr" },
  { edition: "bn.bengali", label: "\u09AC\u09BE\u0982\u09B2\u09BE (Bengali)", dir: "ltr" },
  { edition: "fa.makarem", label: "\u0641\u0627\u0631\u0633\u06CC (\u0645\u06A9\u0627\u0631\u0645)", dir: "rtl" },
  { edition: "zh.jian", label: "\u4E2D\u6587 (Ma Jian)", dir: "ltr" },
  { edition: "ms.basmeih", label: "Bahasa Melayu", dir: "ltr" },
  { edition: "hi.hindi", label: "\u0939\u093F\u0928\u094D\u0926\u0940 (Hindi)", dir: "ltr" },
  { edition: "pt.elhayek", label: "Portugu\xEAs (El-Hayek)", dir: "ltr" },
  { edition: "it.piccardo", label: "Italiano (Piccardo)", dir: "ltr" }
];
function getTranslationDir(edition) {
  return QURAN_TRANSLATION_OPTIONS.find((o) => o.edition === edition)?.dir || "ltr";
}
var DEFAULT_AR = {
  isArabic: true,
  appName: "\u0635\u0627\u0646\u0639 \u0627\u0644\u0641\u064A\u062F\u064A\u0648\u0647\u0627\u062A \u0627\u0644\u0625\u0633\u0644\u0627\u0645\u064A\u0629",
  quranStudio: "\u0627\u0633\u062A\u0648\u062F\u064A\u0648 \u0627\u0644\u0642\u0631\u0622\u0646 \u0627\u0644\u0643\u0631\u064A\u0645",
  hadithStudio: "\u0627\u0633\u062A\u0648\u062F\u064A\u0648 \u0627\u0644\u0623\u062D\u0627\u062F\u064A\u062B \u0627\u0644\u0646\u0628\u0648\u064A\u0629",
  savedLibrary: "\u0645\u0643\u062A\u0628\u062A\u064A \u0627\u0644\u0645\u062D\u0644\u064A\u0629",
  exportMp4: "\u062A\u0635\u062F\u064A\u0631 MP4",
  exporting: "\u062C\u0627\u0631\u064A \u0627\u0644\u062A\u0635\u062F\u064A\u0631...",
  livePreview: "\u0627\u0644\u0645\u0639\u0627\u064A\u0646\u0629 \u0627\u0644\u062D\u064A\u0629 \u0627\u0644\u0645\u0628\u0627\u0634\u0631\u0629",
  dimensions: "\u0627\u0644\u0623\u0628\u0639\u0627\u062F",
  duration: "\u0627\u0644\u0645\u062F\u0629",
  playPreview: "\u062A\u0634\u063A\u064A\u0644 \u0627\u0644\u0645\u0639\u0627\u064A\u0646\u0629",
  pausePreview: "\u0625\u064A\u0642\u0627\u0641 \u0645\u0624\u0642\u062A",
  prevStep: "\u0627\u0644\u062E\u0637\u0648\u0629 \u0627\u0644\u0633\u0627\u0628\u0642\u0629",
  nextStep: "\u0627\u0644\u062E\u0637\u0648\u0629 \u0627\u0644\u062A\u0627\u0644\u064A\u0629",
  startExport: "\u0627\u0628\u062F\u0623 \u0627\u0644\u062A\u0635\u062F\u064A\u0631",
  stepOf: "\u0627\u0644\u062E\u0637\u0648\u0629",
  step1Quran: "\u0627\u0644\u0622\u064A\u0627\u062A \u0648\u0627\u0644\u0642\u0627\u0631\u0626",
  step2Bg: "\u0627\u0644\u062E\u0644\u0641\u064A\u0627\u062A \u0627\u0644\u0630\u0643\u064A\u0629",
  step3Text: "\u0627\u0644\u0646\u0635 \u0648\u0627\u0644\u062E\u0637\u0648\u0637",
  step4Size: "\u0627\u0644\u0645\u0642\u0627\u0633 \u0648\u0627\u0644\u062A\u0635\u062F\u064A\u0631",
  step1Hadith: "\u0645\u0643\u062A\u0628\u0629 \u0627\u0644\u0623\u062D\u0627\u062F\u064A\u062B",
  step2Voice: "\u0627\u0644\u0635\u0648\u062A \u0627\u0644\u0631\u062C\u0627\u0644\u064A",
  step3HadithStyle: "\u0627\u0644\u062E\u0644\u0641\u064A\u0629 \u0648\u0627\u0644\u062E\u0637 \u0648\u0627\u0644\u0645\u0642\u0627\u0633",
  qStep1Title: "\u0627\u0644\u062E\u0637\u0648\u0629 1: \u0627\u062E\u062A\u064A\u0627\u0631 \u0627\u0644\u0622\u064A\u0627\u062A \u0648\u0627\u0644\u0642\u0627\u0631\u0626",
  qStep1Sub: "\u062A\u0644\u0627\u0648\u0629 \u0645\u062A\u0635\u0644\u0629 \u0628\u062F\u0648\u0646 \u062A\u0642\u0637\u064A\u0639 \u0645\u0639 \u0645\u0632\u0627\u0645\u0646\u0629 \u0631\u0633\u0645\u064A\u0629 \u062F\u0642\u064A\u0642\u0629 \u0628\u0627\u0644\u0645\u0644\u064A \u062B\u0627\u0646\u064A\u0629 \u0644\u0643\u0644 \u0622\u064A\u0629",
  modeSingle: "\u0633\u0648\u0631\u0629 \u0645\u062D\u062F\u062F\u0629",
  modeCustom: "\u0642\u0627\u0626\u0645\u0629 \u0628\u0627\u0644\u062A\u0631\u062A\u064A\u0628",
  modeMulti: "\u0633\u0648\u0631 \u0645\u062A\u062A\u0627\u0644\u064A\u0629",
  modeFullMushaf: "\u0627\u0644\u0645\u0635\u062D\u0641 \u0643\u0627\u0645\u0644\u0627\u064B",
  searchSurahPlaceholder: "\u0627\u0628\u062D\u062B \u0628\u0627\u0633\u0645 \u0627\u0644\u0633\u0648\u0631\u0629 \u0623\u0648 \u0631\u0642\u0645\u0647\u0627 (\u0645\u062B\u0627\u0644: \u0627\u0644\u0643\u0647\u0641\u060C \u064A\u0633\u060C 18)...",
  selectSurah: "\u0627\u062E\u062A\u0631 \u0627\u0644\u0633\u0648\u0631\u0629",
  fromSurah: "\u0645\u0646 \u0627\u0644\u0633\u0648\u0631\u0629",
  toSurah: "\u0625\u0644\u0649 \u0627\u0644\u0633\u0648\u0631\u0629",
  selectAyahRange: "\u062A\u062D\u062F\u064A\u062F \u0646\u0637\u0627\u0642 \u0627\u0644\u0622\u064A\u0627\u062A",
  selectAyahThenAdd: "\u062A\u062D\u062F\u064A\u062F \u0627\u0644\u0622\u064A\u0627\u062A \u062B\u0645 \u0625\u0636\u0627\u0641\u062A\u0647\u0627 \u0644\u0644\u0642\u0627\u0626\u0645\u0629",
  fullSurahBtn: "\u0627\u0644\u0633\u0648\u0631\u0629 \u0643\u0627\u0645\u0644\u0629",
  ayahUnit: "\u0622\u064A\u0629",
  fromAyah: "\u0645\u0646 \u0622\u064A\u0629 \u0631\u0642\u0645",
  toAyah: "\u0625\u0644\u0649 \u0622\u064A\u0629 \u0631\u0642\u0645",
  addToPlaylist: "\u0625\u0636\u0627\u0641\u0629 \u0644\u0644\u0642\u0627\u0626\u0645\u0629",
  playlistOrder: "\u062A\u0631\u062A\u064A\u0628 \u0627\u0644\u062A\u0634\u063A\u064A\u0644",
  playlistHint: "\u0631\u062A\u0651\u0628 \u0627\u0644\u0633\u0648\u0631 \u0643\u0645\u0627 \u062A\u0631\u064A\u062F \u0642\u0628\u0644 \u0627\u0644\u062A\u0643\u0631\u0627\u0631",
  playlistEmpty: "\u0623\u0636\u0641 \u0633\u0648\u0631\u0629 \u0648\u0627\u062D\u062F\u0629 \u0623\u0648 \u0623\u0643\u062B\u0631 \u0644\u0628\u0646\u0627\u0621 \u0642\u0627\u0626\u0645\u062A\u0643 \u0628\u0627\u0644\u062A\u0631\u062A\u064A\u0628",
  reciterLabelPrefix: "\u0627\u0644\u0634\u064A\u062E \u0627\u0644\u0642\u0627\u0631\u0626",
  reciterLabelSuffix: "\u0642\u0627\u0631\u0626\u0627\u064B \u0628\u0635\u0648\u062A\u0647 \u0627\u0644\u0623\u0635\u0644\u064A \u0627\u0644\u0645\u0639\u062A\u0645\u062F",
  previewVoice: "\u062A\u062C\u0631\u0628\u0629 \u0627\u0644\u0635\u0648\u062A",
  stopPreview: "\u0625\u064A\u0642\u0627\u0641",
  repeatTitle: "\u062A\u0643\u0631\u0627\u0631 \u0627\u0644\u062A\u0644\u0627\u0648\u0629 \u0648\u0627\u0644\u062E\u0644\u0641\u064A\u0627\u062A",
  repeatDesc: "\u064A\u0643\u0631\u0651\u0631 \u0627\u0644\u0622\u064A\u0627\u062A \u0623\u0648 \u0642\u0627\u0626\u0645\u0629 \u0627\u0644\u0633\u0648\u0631 \u0628\u0627\u0644\u062A\u0631\u062A\u064A\u0628 \u0645\u0639 \u0643\u0644 \u0627\u0644\u0641\u064A\u062F\u064A\u0648\u0647\u0627\u062A \u0648\u0627\u0644\u0635\u0648\u0631 \u0627\u0644\u0645\u062E\u062A\u0627\u0631\u0629 \u0645\u0639\u0627\u064B",
  repeatByCount: "\u0627\u0644\u062A\u0643\u0631\u0627\u0631 \u0628\u0639\u062F\u062F \u0627\u0644\u0645\u0631\u0627\u062A",
  repeatByDuration: "\u0627\u0644\u062A\u0643\u0631\u0627\u0631 \u0628\u0627\u0644\u062F\u0642\u0627\u0626\u0642 \u0648\u0627\u0644\u0633\u0627\u0639\u0627\u062A",
  once: "\u0645\u0631\u0629 \u0648\u0627\u062D\u062F\u0629",
  twice: "\u0645\u0631\u062A\u0627\u0646",
  times: "\u0645\u0631\u0627\u062A",
  timeSingle: "\u0645\u0631\u0629",
  customCount: "\u0639\u062F\u062F \u0645\u062E\u0635\u0635:",
  minutesShort: "\u062F",
  hourSingle: "\u0633\u0627\u0639\u0629",
  hoursPlural: "\u0633\u0627\u0639\u0627\u062A",
  originalLabel: "\u0627\u0644\u0623\u0635\u0644\u064A\u0629",
  customDurationLabel: "\u0645\u062F\u0629 \u0645\u062E\u0635\u0635\u0629 (\u0628\u0627\u0644\u062F\u0642\u0627\u0626\u0642):",
  minutesZeroOriginal: "\u062F\u0642\u064A\u0642\u0629 (0 = \u0627\u0644\u0623\u0635\u0644\u064A\u0629)",
  loadingVerses: "\u062C\u0627\u0631\u064A \u062C\u0644\u0628 \u0627\u0644\u0622\u064A\u0627\u062A \u0648\u0627\u0644\u062A\u0648\u0642\u064A\u062A\u0627\u062A \u0627\u0644\u0631\u0633\u0645\u064A\u0629...",
  versesConnectedNoGap: "\u0622\u064A\u0629 \u0645\u062A\u0635\u0644\u0629 \u0628\u062F\u0648\u0646 \u0641\u0648\u0627\u0635\u0644",
  verseWord: "\u0622\u064A\u0629",
  qStep2Title: "\u0627\u0644\u062E\u0637\u0648\u0629 2: \u0645\u0643\u062A\u0628\u0629 \u0627\u0644\u062E\u0644\u0641\u064A\u0627\u062A \u0627\u0644\u0645\u062A\u062D\u0631\u0643\u0629 \u0627\u0644\u0646\u0642\u064A\u0629",
  qStep2Sub: "\u0622\u0644\u0627\u0641 \u0627\u0644\u0641\u064A\u062F\u064A\u0648\u0647\u0627\u062A \u0627\u0644\u0637\u0628\u064A\u0639\u064A\u0629 \u0627\u0644\u0647\u0627\u062F\u0626\u0629 \u0627\u0644\u0646\u0642\u064A\u0629 (\u0628\u062F\u0648\u0646 \u0623\u064A \u0645\u062D\u062A\u0648\u0649 \u063A\u064A\u0631 \u0644\u0627\u0626\u0642) \u0648\u062A\u0638\u0647\u0631 \u0645\u0628\u0627\u0634\u0631\u0629 \u0641\u064A \u0627\u0644\u0645\u0639\u0627\u064A\u0646\u0629",
  qStep3Title: "\u0627\u0644\u062E\u0637\u0648\u0629 3: \u0627\u0644\u062E\u0637\u0648\u0637 \u0648\u0627\u0644\u0623\u0644\u0648\u0627\u0646 \u0648\u0627\u0644\u062A\u0631\u062C\u0645\u0629 \u0648\u0627\u0633\u0645 \u0627\u0644\u0634\u064A\u062E",
  qStep3Sub: "\u0627\u062E\u062A\u0631 \u0623\u064A \u0644\u0648\u0646 \u0628\u0645\u0627 \u0641\u064A\u0647 \u0627\u0644\u0623\u0633\u0648\u062F\u060C \u0648\u0623\u0636\u0641 \u0627\u0633\u0645 \u0627\u0644\u0634\u064A\u062E \u0627\u0644\u0642\u0627\u0631\u0626 \u0648\u062A\u0631\u062C\u0645\u0629 \u0627\u0644\u0622\u064A\u0629 \u0628\u0640 15 \u0644\u063A\u0629 \u0639\u0627\u0644\u0645\u064A\u0629",
  qStep4Title: "\u0627\u0644\u062E\u0637\u0648\u0629 4: \u0645\u0642\u0627\u0633 \u0627\u0644\u0641\u064A\u062F\u064A\u0648 \u0648\u062C\u0648\u062F\u0629 \u0627\u0644\u062A\u0635\u062F\u064A\u0631",
  qStep4Sub: "\u0627\u062E\u062A\u0631 \u0645\u0646 \u0628\u064A\u0646 8 \u0645\u0642\u0627\u0633\u0627\u062A \u062C\u0627\u0647\u0632\u0629 \u0644\u062C\u0645\u064A\u0639 \u0645\u0646\u0635\u0627\u062A \u0627\u0644\u062A\u0648\u0627\u0635\u0644 \u0627\u0644\u0627\u062C\u062A\u0645\u0627\u0639\u064A",
  exportFinalMp4: "\u062A\u0635\u062F\u064A\u0631 \u0627\u0644\u0641\u064A\u062F\u064A\u0648 \u0627\u0644\u0646\u0647\u0627\u0626\u064A (MP4)",
  hStep1Title: "\u0627\u0644\u062E\u0637\u0648\u0629 1: \u0645\u0648\u0633\u0648\u0639\u0629 \u0627\u0644\u0623\u062D\u0627\u062F\u064A\u062B \u0627\u0644\u0646\u0628\u0648\u064A\u0629 \u0627\u0644\u0645\u0639\u062A\u0645\u062F\u0629",
  hStep1Sub: "\u0623\u0643\u062B\u0631 \u0645\u0646 50,000 \u062D\u062F\u064A\u062B \u0646\u0628\u0648\u064A \u0645\u0648\u062B\u0642 \u0645\u0646 17 \u0643\u062A\u0627\u0628\u0627\u064B \u0645\u0646 \u0643\u062A\u0628 \u0627\u0644\u0633\u0646\u0629 \u0627\u0644\u0645\u0639\u062A\u0645\u062F\u0629 \u0645\u0639 \u0627\u0644\u0641\u0648\u0627\u0635\u0644 \u0627\u0644\u0635\u0648\u062A\u064A\u0629",
  sourceBookLabel: "\u0627\u0644\u0645\u0635\u062F\u0631 / \u0627\u0644\u0643\u062A\u0627\u0628",
  hSearchPlaceholder: "\u0627\u0628\u062D\u062B \u0628\u062F\u0648\u0646 \u062A\u0634\u0643\u064A\u0644: \u0627\u0644\u0635\u0628\u0631\u060C \u0628\u0631 \u0627\u0644\u0648\u0627\u0644\u062F\u064A\u0646\u060C \u0627\u0644\u0635\u062F\u0642...",
  searchBtn: "\u0628\u062D\u062B",
  searchingBtn: "\u0628\u062D\u062B...",
  randomBtn: "\u0639\u0634\u0648\u0627\u0626\u064A",
  hadithCountFound: "\u0639\u062F\u062F \u0627\u0644\u0623\u062D\u0627\u062F\u064A\u062B \u0627\u0644\u0641\u0639\u0644\u064A\u0629 \u0641\u064A \u0647\u0630\u0647 \u0627\u0644\u0642\u0627\u0626\u0645\u0629:",
  hadithWord: "\u062D\u062F\u064A\u062B",
  addAfterPrevHint: "\u0627\u0636\u063A\u0637 \u0644\u0625\u0636\u0627\u0641\u062A\u0647 \u0645\u0628\u0627\u0634\u0631\u0629 \u0628\u0639\u062F \u0627\u0644\u062D\u062F\u064A\u062B \u0627\u0644\u0633\u0627\u0628\u0642",
  loadingHadithList: "\u062C\u0627\u0631\u064A \u062C\u0644\u0628 \u0627\u0644\u0623\u062D\u0627\u062F\u064A\u062B \u0645\u0646 \u0643\u062A\u0628 \u0627\u0644\u0633\u0646\u0629 \u0627\u0644\u0645\u0639\u062A\u0645\u062F\u0629...",
  noHadithFound: "\u0644\u0645 \u064A\u062A\u0645 \u0627\u0644\u0639\u062B\u0648\u0631 \u0639\u0644\u0649 \u0646\u062A\u0627\u0626\u062C \u0645\u0637\u0627\u0628\u0642\u0629. \u062C\u0631\u0651\u0628 \u0643\u0644\u0645\u0629 \u0623\u062E\u0631\u0649.",
  addAgain: "\u0625\u0636\u0627\u0641\u0629 \u0645\u0631\u0629 \u0623\u062E\u0631\u0649",
  addAfter: "\u0625\u0636\u0627\u0641\u0629 \u0628\u0639\u062F\u0647",
  prevPage: "\u0627\u0644\u0633\u0627\u0628\u0642",
  nextPage: "\u0627\u0644\u062A\u0627\u0644\u064A",
  pageWord: "\u0635\u0641\u062D\u0629",
  ofWord: "\u0645\u0646",
  hadithQueueTitle: "\u0633\u0644\u0633\u0644\u0629 \u0627\u0644\u0623\u062D\u0627\u062F\u064A\u062B \u0628\u0627\u0644\u062A\u0631\u062A\u064A\u0628",
  addHadithPrompt: "\u0623\u0636\u0641 \u062D\u062F\u064A\u062B\u0627\u064B \u0645\u0646 \u0627\u0644\u0642\u0627\u0626\u0645\u0629 \u0623\u0639\u0644\u0627\u0647 \u0644\u0644\u0628\u062F\u0621.",
  separatorToggle: "\u0641\u0627\u0635\u0644 \u0635\u0648\u062A\u064A \u0648\u0645\u0631\u0626\u064A \u0628\u064A\u0646 \u0627\u0644\u0623\u062D\u0627\u062F\u064A\u062B",
  separatorPreview: "\u0627\u0633\u0645\u0639 \u0645\u062B\u0627\u0644\u0627\u064B",
  separatorDesc: "\u064A\u0646\u0637\u0642 \u0627\u0644\u0631\u0627\u0648\u064A \u0634\u0627\u0634\u0629 \u0627\u0646\u062A\u0642\u0627\u0644\u064A\u0629 \u0630\u0647\u0628\u064A\u0629 \u0623\u0646\u064A\u0642\u0629 \u0628\u064A\u0646 \u0643\u0644 \u062D\u062F\u064A\u062B \u0648\u0627\u0644\u0630\u064A \u064A\u0644\u064A\u0647 (\u0645\u062B\u0644: \xAB\u0648\u0627\u0644\u0622\u0646 \u0645\u0639 \u0627\u0644\u062D\u062F\u064A\u062B \u0627\u0644\u062B\u0627\u0646\u064A\xBB).",
  sepStyleIntro: "\u0648\u0627\u0644\u0622\u0646 \u0645\u0639 \u0627\u0644\u062D\u062F\u064A\u062B \u0627\u0644\u062B\u0627\u0646\u064A",
  sepStyleSimple: "\u0627\u0644\u062D\u062F\u064A\u062B \u0627\u0644\u062B\u0627\u0646\u064A",
  sepStyleNumbered: "\u0627\u0644\u062D\u062F\u064A\u062B \u0631\u0642\u0645 2",
  sepIncludeFirst: "\u0625\u0636\u0627\u0641\u0629 \u0641\u0627\u0635\u0644 \xAB\u0627\u0644\u062D\u062F\u064A\u062B \u0627\u0644\u0623\u0648\u0644\xBB \u0641\u064A \u0628\u062F\u0627\u064A\u0629 \u0623\u0648\u0644 \u062D\u062F\u064A\u062B \u0623\u064A\u0636\u0627\u064B",
  hStep2Title: "\u0627\u0644\u062E\u0637\u0648\u0629 2: \u0623\u0635\u0648\u0627\u062A \u0631\u062C\u0627\u0644\u064A\u0629 \u0639\u0631\u0628\u064A\u0629 \u0645\u062C\u0627\u0646\u064A\u0629 \u0644\u0644\u0623\u0628\u062F (Edge TTS)",
  hStep2Sub: "8 \u0623\u0635\u0648\u0627\u062A \u0631\u062C\u0627\u0644\u064A\u0629 \u0639\u0631\u0628\u064A\u0629 \u0641\u0642\u0637 \u0639\u0628\u0631 Edge TTS \u0627\u0644\u0645\u062C\u0627\u0646\u064A \u0644\u0644\u0623\u0628\u062F \u2014 \u0628\u062F\u0648\u0646 \u0623\u064A \u0623\u0635\u0648\u0627\u062A \u0646\u0633\u0627\u0626\u064A\u0629 \u0648\u0628\u062F\u0648\u0646 \u0623\u064A \u0627\u0634\u062A\u0631\u0627\u0643",
  chooseMaleNarrator: "\u0627\u062E\u062A\u0631 \u0627\u0644\u0631\u0627\u0648\u064A \u0627\u0644\u0631\u062C\u0627\u0644\u064A",
  preparingMaleVoice: "\u062C\u0627\u0631\u064A \u062A\u062C\u0647\u064A\u0632 \u0627\u0644\u0635\u0648\u062A \u0627\u0644\u0631\u062C\u0627\u0644\u064A...",
  stopVoicePreview: "\u0625\u064A\u0642\u0627\u0641 \u062A\u062C\u0631\u0628\u0629 \u0627\u0644\u0635\u0648\u062A",
  previewMaleVoice: "\u062A\u062C\u0631\u0628\u0629 \u0642\u0631\u0627\u0621\u0629 \u0627\u0644\u0631\u0627\u0648\u064A \u0627\u0644\u0645\u062E\u062A\u0627\u0631",
  speechSpeedLabel: "\u0633\u0631\u0639\u0629 \u0627\u0644\u0625\u0644\u0642\u0627\u0621",
  speedSlow: "\u0628\u0637\u064A\u0626\u0629",
  speedMedium: "\u0645\u062A\u0648\u0633\u0637\u0629",
  speedFast: "\u0633\u0631\u064A\u0639\u0629",
  ambientLabel: "\u0645\u0624\u062B\u0631\u0627\u062A \u0637\u0628\u064A\u0639\u064A\u0629 \u0647\u0627\u062F\u0626\u0629 \u0641\u064A \u0627\u0644\u062E\u0644\u0641\u064A\u0629 (\u0627\u062E\u062A\u064A\u0627\u0631\u064A\u0629)",
  ambientNone: "\u0628\u062F\u0648\u0646 \u0645\u0624\u062B\u0631\u0627\u062A",
  ambientRain: "\u0645\u0637\u0631 \u062E\u0641\u064A\u0641",
  ambientWind: "\u0631\u064A\u0627\u062D \u0647\u0627\u062F\u0626\u0629",
  hTabBg: "\u0627\u0644\u062E\u0644\u0641\u064A\u0627\u062A",
  hTabFont: "\u0627\u0644\u062E\u0637\u0648\u0637 \u0648\u0627\u0644\u0623\u0644\u0648\u0627\u0646",
  hTabSize: "\u0627\u0644\u0645\u0642\u0627\u0633 \u0648\u0627\u0644\u062A\u0635\u062F\u064A\u0631",
  exportHadithMp4: "\u062A\u0635\u062F\u064A\u0631 \u0641\u064A\u062F\u064A\u0648 \u0627\u0644\u062D\u062F\u064A\u062B (MP4)",
  bgSearchPlaceholder: "\u0627\u0628\u062D\u062B: \u0645\u0637\u0631\u060C \u0634\u0644\u0627\u0644\u060C \u0628\u062D\u0631\u060C \u0633\u0645\u0627\u0621\u060C \u0644\u064A\u0644\u060C \u063A\u0627\u0628\u0629\u060C \u062C\u0628\u0627\u0644\u060C \u0635\u062D\u0631\u0627\u0621...",
  bgHalalNote: "\u0627\u0644\u062E\u0644\u0641\u064A\u0627\u062A \u0645\u0641\u0644\u062A\u0631\u0629 \u062A\u0644\u0642\u0627\u0626\u064A\u0627\u064B: \u0637\u0628\u064A\u0639\u0629 \u0641\u0642\u0637 \u2014 \u0628\u062F\u0648\u0646 \u0623\u0634\u062E\u0627\u0635 \u0623\u0648 \u0646\u0633\u0627\u0621 \u0623\u0648 \u0645\u0648\u0633\u064A\u0642\u0649 \u0623\u0648 \u0631\u0645\u0648\u0632 \u0623\u062F\u064A\u0627\u0646 \u0623\u062E\u0631\u0649 \u0623\u0648 \u062D\u064A\u0648\u0627\u0646\u0627\u062A \u0645\u062D\u0631\u0645\u0629.",
  bgTypeVideo: "\u0641\u064A\u062F\u064A\u0648 \u0645\u062A\u062D\u0631\u0643",
  bgTypeAll: "\u0627\u0644\u0643\u0644",
  bgTypeImage: "\u0635\u0648\u0631 \u0637\u0628\u064A\u0639\u064A\u0629",
  bgLoopTitle: "\u0646\u0638\u0627\u0645 \u062A\u0634\u063A\u064A\u0644 \u0648\u062A\u0643\u0631\u0627\u0631 \u0627\u0644\u062E\u0644\u0641\u064A\u0627\u062A (\u062D\u062A\u0649 20 \u0633\u0627\u0639\u0629)",
  bgLoopRotate: "\u062A\u0628\u062F\u064A\u0644 \u0645\u0633\u062A\u0645\u0631 (\u062D\u062A\u0649 20 \u0633\u0627\u0639\u0629)",
  bgLoopRotateDesc: "\u064A\u0646\u062A\u0642\u0644 \u0628\u0633\u0644\u0627\u0633\u0629 \u0628\u064A\u0646 \u0627\u0644\u0645\u0634\u0627\u0647\u062F \u0627\u0644\u0645\u062E\u062A\u0627\u0631\u0629 \u0648\u064A\u0639\u064A\u062F\u0647\u0627 \u0628\u0634\u0643\u0644 \u0644\u0627 \u0646\u0647\u0627\u0626\u064A",
  bgLoopFull: "\u0643\u0627\u0645\u0644 \u0644\u0643\u0627\u0645\u0644 (\u0628\u062F\u0648\u0646 \u062A\u0643\u0631\u0627\u0631)",
  bgLoopFullDesc: "\u064A\u0639\u0631\u0636 \u0643\u0644 \u0641\u064A\u062F\u064A\u0648 \u062A\u062E\u062A\u0627\u0631\u0647 \u0628\u0645\u062F\u062A\u0647 \u0627\u0644\u0623\u0635\u0644\u064A\u0629 \u0643\u0627\u0645\u0644\u0629 \u0645\u0646 \u0628\u062F\u0627\u064A\u062A\u0647 \u0644\u0646\u0647\u0627\u064A\u062A\u0647 \u062B\u0645 \u064A\u0646\u062A\u0642\u0644 \u0644\u0644\u0641\u064A\u062F\u064A\u0648 \u0627\u0644\u062A\u0627\u0644\u064A \u0628\u0627\u0644\u062A\u0631\u062A\u064A\u0628 \u0628\u062F\u0648\u0646 \u0642\u0635 \u0623\u0648 \u062A\u0643\u0631\u0627\u0631",
  bgLoopExtend: "\u062A\u0645\u062F\u062F \u062A\u0644\u0642\u0627\u0626\u064A \u0628\u0639\u062F\u062F \u0627\u0644\u0645\u0634\u0627\u0647\u062F",
  bgLoopExtendDesc: "\u064A\u0648\u0632\u0651\u0639 \u0627\u0644\u0645\u0634\u0627\u0647\u062F \u0627\u0644\u0645\u062E\u062A\u0627\u0631\u0629 \u0628\u0627\u0644\u062A\u0633\u0627\u0648\u064A \u0639\u0644\u0649 \u0643\u0627\u0645\u0644 \u0645\u062F\u0629 \u0627\u0644\u0641\u064A\u062F\u064A\u0648",
  bgLoopSingle: "\u062E\u0644\u0641\u064A\u0629 \u0648\u0627\u062D\u062F\u0629 \u0645\u0645\u062F\u062F\u0629 \u0644\u0644\u0646\u0647\u0627\u064A\u0629",
  bgLoopSingleDesc: "\u064A\u0628\u0642\u0649 \u0639\u0644\u0649 \u062E\u0644\u0641\u064A\u0629 \u0648\u0627\u062D\u062F\u0629 \u0647\u0627\u062F\u0626\u0629 \u062D\u062A\u0649 \u0622\u062E\u0631 \u0644\u062D\u0638\u0629",
  overlayDarknessLabel: "\u0625\u0639\u062A\u0627\u0645 \u0627\u0644\u062E\u0644\u0641\u064A\u0629 \u0644\u0648\u0636\u0648\u062D \u0627\u0644\u0646\u0635",
  add20Random: "\u0625\u0636\u0627\u0641\u0629 20 \u0641\u064A\u062F\u064A\u0648 \u0639\u0634\u0648\u0627\u0626\u064A",
  selectAllVisible: "\u062A\u062D\u062F\u064A\u062F \u0643\u0644 \u0627\u0644\u0645\u0639\u0631\u0648\u0636",
  availableDirectly: "\u0627\u0644\u0645\u062A\u0648\u0641\u0631 \u0645\u0628\u0627\u0634\u0631\u0629:",
  selectedForLoop: "\u0627\u0644\u0645\u062E\u062A\u0627\u0631 \u0644\u0644\u062A\u0643\u0631\u0627\u0631:",
  videoLabel: "\u0641\u064A\u062F\u064A\u0648",
  photoLabel: "\u0635\u0648\u0631\u0629",
  secUnit: "\u062B",
  quranFontLabel: "\u0627\u0644\u062E\u0637 \u0627\u0644\u0642\u0631\u0622\u0646\u064A",
  hadithFontLabel: "\u062E\u0637 \u0639\u0631\u0636 \u0627\u0644\u062D\u062F\u064A\u062B",
  fontSizeLabel: "\u062D\u062C\u0645 \u0627\u0644\u062E\u0637",
  verseTextColorLabel: "\u0644\u0648\u0646 \u0646\u0635 \u0627\u0644\u0622\u064A\u0629",
  hadithTextColorLabel: "\u0644\u0648\u0646 \u0646\u0635 \u0627\u0644\u062D\u062F\u064A\u062B",
  metaColorQuranLabel: "\u0644\u0648\u0646 \u0627\u0633\u0645 \u0627\u0644\u0633\u0648\u0631\u0629 \u0648\u0631\u0642\u0645 \u0627\u0644\u0622\u064A\u0629 \u0648\u0627\u0633\u0645 \u0627\u0644\u0634\u064A\u062E",
  metaColorHadithLabel: "\u0644\u0648\u0646 \u0627\u0633\u0645 \u0627\u0644\u0643\u062A\u0627\u0628 \u0648\u0631\u0642\u0645 \u0627\u0644\u0634\u0631\u064A\u062D\u0629 \u0648\u0627\u0644\u0631\u0627\u0648\u064A",
  translationColorLabel: "\u0644\u0648\u0646 \u0646\u0635 \u0627\u0644\u062A\u0631\u062C\u0645\u0629 \u0623\u0633\u0641\u0644 \u0627\u0644\u0622\u064A\u0629",
  narratorGradeColorLabel: "\u0644\u0648\u0646 \u0627\u0633\u0645 \u0627\u0644\u0635\u062D\u0627\u0628\u064A \u0648\u062F\u0631\u062C\u0629 \u0627\u0644\u062D\u062F\u064A\u062B",
  customColor: "\u0645\u062E\u0635\u0635",
  textPosLabel: "\u0645\u0648\u0642\u0639 \u0627\u0644\u0646\u0635 \u0639\u0644\u0649 \u0627\u0644\u0634\u0627\u0634\u0629",
  posTop: "\u0623\u0639\u0644\u0649",
  posCenter: "\u0648\u0633\u0637 \u0627\u0644\u0634\u0627\u0634\u0629",
  posBottom: "\u0623\u0633\u0641\u0644",
  toggleShadow: "\u0625\u0636\u0627\u0641\u0629 \u0638\u0644 \u0644\u0644\u0646\u0635 \u0644\u0648\u0636\u0648\u062D \u0623\u0639\u0644\u0649",
  toggleStroke: "\u0625\u0636\u0627\u0641\u0629 \u0625\u0637\u0627\u0631 \u062E\u0627\u0631\u062C\u064A (Stroke)",
  toggleCornerQuran: "\u0639\u0631\u0636 \u0627\u0633\u0645 \u0627\u0644\u0633\u0648\u0631\u0629 \u0648\u0631\u0642\u0645 \u0627\u0644\u0622\u064A\u0629 \u0641\u064A \u0627\u0644\u0632\u0627\u0648\u064A\u0629",
  toggleCornerHadith: "\u0639\u0631\u0636 \u0627\u0633\u0645 \u0627\u0644\u0643\u062A\u0627\u0628 \u0648\u0631\u0642\u0645 \u0627\u0644\u0634\u0631\u064A\u062D\u0629 \u0641\u064A \u0627\u0644\u0632\u0627\u0648\u064A\u0629",
  toggleReciterQuran: "\u0639\u0631\u0636 \u0627\u0633\u0645 \u0627\u0644\u0634\u064A\u062E \u0627\u0644\u0642\u0627\u0631\u0626 \u0639\u0644\u0649 \u0627\u0644\u0641\u064A\u062F\u064A\u0648",
  toggleReciterHadith: "\u0639\u0631\u0636 \u0627\u0633\u0645 \u0627\u0644\u0631\u0627\u0648\u064A \u0627\u0644\u0635\u0648\u062A\u064A \u0639\u0644\u0649 \u0627\u0644\u0641\u064A\u062F\u064A\u0648",
  toggleTranslation: "\u0639\u0631\u0636 \u062A\u0631\u062C\u0645\u0629 \u0627\u0644\u0622\u064A\u0629 \u0628\u0644\u063A\u0629 \u0623\u062E\u0631\u0649 \u0623\u0633\u0641\u0644 \u0627\u0644\u0646\u0635 \u0627\u0644\u0639\u0631\u0628\u064A",
  translationLangLabel: "\u0644\u063A\u0629 \u0627\u0644\u062A\u0631\u062C\u0645\u0629 \u0623\u0633\u0641\u0644 \u0627\u0644\u0622\u064A\u0629 (15 \u0644\u063A\u0629 \u0639\u0627\u0644\u0645\u064A\u0629)",
  preparingAudio: "\u062C\u0627\u0631\u064A \u062A\u062C\u0647\u064A\u0632 \u0627\u0644\u0635\u0648\u062A...",
  videoBadge: "\u0641\u064A\u062F\u064A\u0648 \u0645\u062A\u062D\u0631\u0643",
  photoBadge: "\u0635\u0648\u0631\u0629",
  separatorBadge: "\u0641\u0627\u0635\u0644",
  exportModalTitle: "\u062A\u0635\u062F\u064A\u0631 \u0627\u0644\u0641\u064A\u062F\u064A\u0648 \u0627\u0644\u0646\u0647\u0627\u0626\u064A (MP4)",
  exportModalDesc: "\u062A\u062A\u0645 \u0645\u0639\u0627\u0644\u062C\u0629 \u0627\u0644\u0641\u064A\u062F\u064A\u0648 \u0645\u062D\u0644\u064A\u0627\u064B \u062F\u0627\u062E\u0644 \u0645\u062A\u0635\u0641\u062D\u0643 \u0628\u0646\u0638\u0627\u0645 \u0627\u0644\u0645\u0639\u0627\u0644\u062C\u0629 \u0627\u0644\u0645\u062C\u0632\u0623\u0629 \u0627\u0644\u0630\u0643\u064A\u0629 \u0644\u0644\u062D\u0641\u0627\u0638 \u0639\u0644\u0649 \u0627\u0633\u062A\u0642\u0631\u0627\u0631 \u0627\u0644\u0630\u0627\u0643\u0631\u0629 \u062D\u062A\u0649 \u0641\u064A \u0627\u0644\u0645\u0642\u0627\u0637\u0639 \u0627\u0644\u0637\u0648\u064A\u0644\u0629 \u062C\u062F\u0627\u064B.",
  exportQualityLabel: "\u062F\u0642\u0629 \u0627\u0644\u0645\u0639\u0627\u0644\u062C\u0629 \u0648\u0627\u0644\u062A\u0635\u062F\u064A\u0631",
  q1080: "1080p \u0641\u0627\u0626\u0642 \u0627\u0644\u062F\u0642\u0629",
  q720: "720p \u062A\u0635\u062F\u064A\u0631 \u0623\u0633\u0631\u0639",
  cancelBtn: "\u0625\u0644\u063A\u0627\u0621",
  startProcessingMp4: "\u0628\u062F\u0621 \u0645\u0639\u0627\u0644\u062C\u0629 \u0627\u0644\u0641\u064A\u062F\u064A\u0648 MP4",
  stopCancelExport: "\u0625\u064A\u0642\u0627\u0641 \u0648\u0625\u0644\u063A\u0627\u0621 \u0627\u0644\u062A\u0635\u062F\u064A\u0631",
  percentLabel: "\u0627\u0644\u0646\u0633\u0628\u0629:",
  chunksLabel: "\u0627\u0644\u0623\u062C\u0632\u0627\u0621:",
  etaLabel: "\u0627\u0644\u0645\u062A\u0628\u0642\u064A:",
  closeBtn: "\u0625\u063A\u0644\u0627\u0642",
  downloadFinalMp4: "\u062A\u062D\u0645\u064A\u0644 \u0627\u0644\u0641\u064A\u062F\u064A\u0648 \u0627\u0644\u0646\u0647\u0627\u0626\u064A \u0628\u0635\u064A\u063A\u0629 MP4",
  exportPartsIntro: "\u0633\u064A\u062A\u0645 \u062A\u0635\u062F\u064A\u0631 \u0627\u0644\u0645\u062D\u062A\u0648\u0649 \u0627\u0644\u0637\u0648\u064A\u0644 \u0643\u0645\u0644\u0641\u0627\u062A MP4 \u0645\u0633\u062A\u0642\u0644\u0629 ({count} \u0645\u0644\u0641) \u2014 \u0633\u0648\u0631\u0629 \u0644\u0643\u0644 \u0645\u0644\u0641 \u2014 \u0648\u062A\u064F\u062D\u0641\u0638 \u062A\u0628\u0627\u0639\u0627\u064B \u062F\u0648\u0646 \u062A\u062C\u0645\u064A\u0639\u0647\u0627 \u0641\u064A \u0645\u0644\u0641 \u0648\u0627\u062D\u062F \u0636\u062E\u0645.",
  exportPartsFilenamesNote: "\u064A\u0645\u0643\u0646\u0643 \u0627\u062E\u062A\u064A\u0627\u0631 \u0645\u062C\u0644\u062F \u0644\u062D\u0641\u0638 \u0643\u0644 \u0627\u0644\u0645\u0644\u0641\u0627\u062A \u0641\u064A\u0647\u060C \u0648\u0625\u0646 \u0644\u0645 \u064A\u062A\u0648\u0641\u0631 \u0630\u0644\u0643 \u0633\u064A\u0628\u062F\u0623 \u062A\u0646\u0632\u064A\u0644 \u0643\u0644 \u0645\u0644\u0641 \u062A\u0644\u0642\u0627\u0626\u064A\u0627\u064B \u0641\u0648\u0631 \u0627\u0643\u062A\u0645\u0627\u0644\u0647.",
  exportLayoutLabel: "\u0637\u0631\u064A\u0642\u0629 \u0627\u0644\u062D\u0641\u0638",
  exportLayoutSeparateTitle: "\u0645\u0644\u0641 \u0645\u0633\u062A\u0642\u0644 \u0644\u0643\u0644 \u0633\u0648\u0631\u0629",
  exportLayoutSeparateHint: "{count} \u0645\u0644\u0641 MP4 \u2014 \u0643\u0644 \u0633\u0648\u0631\u0629 \u0628\u0645\u0644\u0641 \u064A\u062D\u0645\u0644 \u0627\u0633\u0645\u0647\u0627 (\u0645\u062B\u0644: \u0633\u0648\u0631\u0629 \u0627\u0644\u0641\u0627\u062A\u062D\u0629.mp4) \u0648\u064A\u064F\u0646\u0632\u064E\u0651\u0644 \u0641\u0648\u0631 \u0627\u0643\u062A\u0645\u0627\u0644\u0647",
  exportLayoutMergedTitle: "\u0645\u0644\u0641\u0627\u062A \u0645\u062F\u0645\u062C\u0629 (\u0633\u0648\u0631 \u0645\u062A\u0639\u062F\u062F\u0629 \u0641\u064A \u0643\u0644 \u0645\u0644\u0641)",
  exportLayoutMergedHint: "{count} \u0645\u0644\u0641 \u0641\u0642\u0637 \u2014 \u0643\u0644 \u0645\u0644\u0641 \u064A\u062C\u0645\u0639 \u0639\u062F\u0629 \u0633\u0648\u0631 \u0645\u062A\u062A\u0627\u0644\u064A\u0629 (\u0646\u062D\u0648 30 \u062F\u0642\u064A\u0642\u0629 \u0644\u0643\u0644 \u0645\u0644\u0641)",
  exportLayoutMergedSummary: "\u0633\u064A\u062A\u0645 \u0625\u0646\u0634\u0627\u0621 {count} \u0645\u0644\u0641 MP4\u060C \u0643\u0644 \u0645\u0644\u0641 \u064A\u062C\u0645\u0639 \u0639\u062F\u0629 \u0633\u0648\u0631 \u0643\u0627\u0645\u0644\u0629 \u0645\u0639 \u062A\u0644\u0627\u0648\u062A\u0647\u0627 \u0627\u0644\u0645\u0643\u062A\u0648\u0628\u0629 \u2014 \u062A\u064F\u062D\u0641\u0638 \u0627\u0644\u0645\u0644\u0641\u0627\u062A \u062A\u0628\u0627\u0639\u0627\u064B.",
  exportLayoutSingleTitle: "\u0641\u064A\u062F\u064A\u0648 \u0648\u0627\u062D\u062F \u0643\u0627\u0645\u0644",
  exportLayoutSingleHint: "\u0645\u0644\u0641 MP4 \u0648\u0627\u062D\u062F \u0628\u0643\u0644 \u0627\u0644\u0645\u062D\u062A\u0648\u0649 ({size})",
  exportLayoutSingleBlockedHint: "\u063A\u064A\u0631 \u0645\u062A\u0627\u062D \u062D\u0627\u0644\u064A\u0627\u064B: \u0627\u0644\u062D\u062C\u0645 \u0627\u0644\u0645\u062A\u0648\u0642\u0639 {size} \u0623\u0643\u0628\u0631 \u0645\u0646 \u0642\u062F\u0631\u0629 \u0627\u0644\u0645\u062A\u0635\u0641\u062D \u0639\u0644\u0649 \u0625\u0646\u0634\u0627\u0626\u0647 \u0628\u0623\u0645\u0627\u0646 \u2014 \u0627\u062E\u062A\u0631 \xAB\u0645\u0644\u0641\u0627\u062A \u0645\u062F\u0645\u062C\u0629\xBB \u0623\u0648 \xAB\u0645\u0644\u0641 \u0645\u0633\u062A\u0642\u0644 \u0644\u0643\u0644 \u0633\u0648\u0631\u0629\xBB",
  exportLayoutSingleSummary: "\u0633\u064A\u062A\u0645 \u0625\u0646\u0634\u0627\u0621 \u0645\u0644\u0641 MP4 \u0648\u0627\u062D\u062F \u064A\u062D\u062A\u0648\u064A \u0639\u0644\u0649 \u0643\u0644 \u0627\u0644\u0633\u0648\u0631 \u0627\u0644\u0645\u062D\u062F\u062F\u0629 \u0645\u0639 \u0627\u0644\u062A\u0644\u0627\u0648\u0629 \u0627\u0644\u0645\u0643\u062A\u0648\u0628\u0629 ({size}). \u0623\u0628\u0642\u0650 \u0627\u0644\u0635\u0641\u062D\u0629 \u0645\u0641\u062A\u0648\u062D\u0629 \u062D\u062A\u0649 \u064A\u0646\u062A\u0647\u064A \u0627\u0644\u062F\u0645\u062C.",
  exportPartsCounterLabel: "\u0627\u0644\u0645\u0644\u0641\u0627\u062A:",
  exportCompletedPartsLabel: "\u0627\u0644\u0645\u0644\u0641\u0627\u062A \u0627\u0644\u0645\u0643\u062A\u0645\u0644\u0629:",
  exportLongWarning: "\u062A\u0646\u0628\u064A\u0647: \u0627\u0644\u062A\u0635\u062F\u064A\u0631 \u0627\u0644\u0637\u0648\u064A\u0644 \u062C\u062F\u0627\u064B (\u0645\u062B\u0644 \u0627\u0644\u0645\u0635\u062D\u0641 \u0627\u0644\u0643\u0627\u0645\u0644) \u064A\u0633\u062A\u063A\u0631\u0642 \u0639\u062F\u0629 \u062F\u0642\u0627\u0626\u0642 \u0639\u0644\u0649 \u0627\u0644\u062E\u0627\u062F\u0645\u060C \u0644\u0630\u0627 \u0623\u0628\u0642\u0650 \u0627\u0644\u0635\u0641\u062D\u0629 \u0645\u0641\u062A\u0648\u062D\u0629 \u062D\u062A\u0649 \u064A\u0646\u062A\u0647\u064A. \u064A\u0645\u0643\u0646\u0643 \u0623\u064A\u0636\u0627\u064B \u062A\u0635\u062F\u064A\u0631 \u0646\u0637\u0627\u0642 \u0645\u062D\u062F\u062F (\u0633\u0648\u0631\u0629 \u0623\u0648 \u0639\u062F\u0629 \u0633\u0648\u0631) \u0644\u0646\u062A\u064A\u062C\u0629 \u0623\u0633\u0631\u0639.",
  exportSavedToFolderLabel: "\u062A\u0645 \u062D\u0641\u0638 \u0627\u0644\u0645\u0644\u0641\u0627\u062A \u0641\u064A \u0627\u0644\u0645\u062C\u0644\u062F:",
  exportAutoDownloadsNote: "\u0628\u062F\u0623 \u062A\u0646\u0632\u064A\u0644 \u0643\u0644 \u0645\u0644\u0641 \u062A\u0644\u0642\u0627\u0626\u064A\u0627\u064B \u0639\u0646\u062F \u0627\u0643\u062A\u0645\u0627\u0644\u0647. \u0625\u0630\u0627 \u0645\u0646\u0639 \u0627\u0644\u0645\u062A\u0635\u0641\u062D \u0627\u0644\u062A\u0646\u0632\u064A\u0644\u0627\u062A \u0627\u0644\u0645\u062A\u0639\u062F\u062F\u0629 \u0641\u0627\u0633\u0645\u062D \u0628\u0647\u0627 \u0645\u0646 \u0634\u0631\u064A\u0637 \u0627\u0644\u0639\u0646\u0648\u0627\u0646.",
  exportCloudFilesNote: "\u0627\u0644\u0645\u0644\u0641\u0627\u062A \u062C\u0627\u0647\u0632\u0629 \u0639\u0644\u0649 \u0627\u0644\u0633\u064A\u0631\u0641\u0631 \u0627\u0644\u0633\u062D\u0627\u0628\u064A \u0644\u0644\u062A\u062D\u0645\u064A\u0644 \u0627\u0644\u0645\u0628\u0627\u0634\u0631 \u0648\u062A\u064F\u062D\u0630\u0641 \u062A\u0644\u0642\u0627\u0626\u064A\u0627\u064B \u0628\u0639\u062F 24 \u0633\u0627\u0639\u0629 \u2014 \u0646\u0632\u0651\u0644 \u0643\u0644 \u0645\u0644\u0641 \u0645\u0646 \u0627\u0644\u0642\u0627\u0626\u0645\u0629 \u0623\u062F\u0646\u0627\u0647.",
  exportLatestFileLabel: "\u062A\u062D\u0645\u064A\u0644 \u0623\u062D\u062F\u062B \u0645\u0644\u0641: {name}",
  exportMultipartDoneTitle: "\u0627\u0643\u062A\u0645\u0644 \u0627\u0644\u062A\u0635\u062F\u064A\u0631: {count} \u0645\u0644\u0641 MP4",
  retryBtn: "\u0625\u0639\u0627\u062F\u0629 \u0627\u0644\u0645\u062D\u0627\u0648\u0644\u0629",
  exportCancelledMsg: "\u062A\u0645 \u0625\u0644\u063A\u0627\u0621 \u0639\u0645\u0644\u064A\u0629 \u0627\u0644\u062A\u0635\u062F\u064A\u0631",
  savedDrawerTitle: "\u0645\u0643\u062A\u0628\u0629 \u0627\u0644\u0641\u064A\u062F\u064A\u0648\u0647\u0627\u062A \u0627\u0644\u0645\u062D\u0641\u0648\u0638\u0629 \u0645\u062D\u0644\u064A\u0627\u064B",
  noSavedVideos: "\u0644\u0627 \u062A\u0648\u062C\u062F \u0641\u064A\u062F\u064A\u0648\u0647\u0627\u062A \u0645\u062D\u0641\u0648\u0638\u0629 \u0645\u062D\u0644\u064A\u0627\u064B \u062D\u062A\u0649 \u0627\u0644\u0622\u0646.",
  noSavedVideosHint: "\u0633\u062A\u0638\u0647\u0631 \u0647\u0646\u0627 \u062A\u0644\u0642\u0627\u0626\u064A\u0627\u064B \u0643\u0627\u0641\u0629 \u0627\u0644\u0641\u064A\u062F\u064A\u0648\u0647\u0627\u062A \u0627\u0644\u062A\u064A \u062A\u0642\u0648\u0645 \u0628\u062A\u0635\u062F\u064A\u0631\u0647\u0627 \u0648\u062D\u0641\u0638\u0647\u0627.",
  downloadShort: "\u062A\u062D\u0645\u064A\u0644",
  savedLocallyNote: "\u0627\u0644\u0641\u064A\u062F\u064A\u0648\u0647\u0627\u062A \u0645\u062E\u0632\u0646\u0629 \u0645\u062D\u0644\u064A\u0627\u064B \u0641\u064A \u0645\u062A\u0635\u0641\u062D\u0643 \u0644\u0633\u0647\u0648\u0644\u0629 \u0627\u0644\u0648\u0635\u0648\u0644 \u0648\u0627\u0644\u062A\u062D\u0645\u064A\u0644 \u0641\u064A \u0623\u064A \u0648\u0642\u062A.",
  exportNativeDesc: "\u062A\u062A\u0645 \u0645\u0639\u0627\u0644\u062C\u0629 \u0627\u0644\u0641\u064A\u062F\u064A\u0648 \u0639\u0644\u0649 \u0627\u0644\u062E\u0627\u062F\u0645 \u0628\u0645\u062D\u0631\u0643 FFmpeg \u0627\u0644\u0623\u0635\u0644\u064A (\u0623\u0633\u0631\u0639 \u0628\u0639\u0634\u0631\u0627\u062A \u0627\u0644\u0645\u0631\u0627\u062A \u0645\u0646 \u0627\u0644\u0645\u062A\u0635\u0641\u062D) \u0645\u0639 \u0625\u0645\u0643\u0627\u0646\u064A\u0629 \u062A\u0635\u062F\u064A\u0631 \u0627\u0644\u0645\u0635\u062D\u0641 \u0627\u0644\u0643\u0627\u0645\u0644 \u0641\u064A \u0645\u0644\u0641 MP4 \u0648\u0627\u062D\u062F.",
  exportNativeBadge: "\u062A\u0635\u062F\u064A\u0631 \u0641\u0627\u0626\u0642 \u0627\u0644\u0633\u0631\u0639\u0629 \u2014 \u0645\u062D\u0631\u0643 FFmpeg \u0623\u0635\u0644\u064A \u0639\u0644\u0649 \u0627\u0644\u062E\u0627\u062F\u0645",
  exportCloudDesc: "\u064A\u062A\u0645 \u0625\u0646\u0634\u0627\u0621 \u0627\u0644\u0641\u064A\u062F\u064A\u0648 \u0641\u064A \u0627\u0644\u062E\u0644\u0641\u064A\u0629 \u0639\u0644\u0649 \u0633\u064A\u0631\u0641\u0631\u0627\u062A GitHub Actions \u0627\u0644\u0645\u062C\u0627\u0646\u064A\u0629\u060C \u0641\u064A\u0628\u0642\u0649 \u0627\u0644\u0645\u0648\u0642\u0639 \u0633\u0631\u064A\u0639\u0627\u064B \u0639\u0644\u0649 \u062C\u0648\u0627\u0644\u0643 \u0648\u064A\u0638\u0647\u0631 \u0632\u0631 \u0627\u0644\u062A\u062D\u0645\u064A\u0644 \u0627\u0644\u0645\u0628\u0627\u0634\u0631 \u0628\u0645\u062C\u0631\u062F \u0627\u0643\u062A\u0645\u0627\u0644 \u0627\u0644\u062A\u0635\u062F\u064A\u0631.",
  exportCloudBadge: "\u062A\u0635\u062F\u064A\u0631 \u0633\u062D\u0627\u0628\u064A \u0641\u064A \u0627\u0644\u062E\u0644\u0641\u064A\u0629 \u2014 GitHub Actions",
  exportStepsGateTitle: "\u0623\u0643\u0645\u0644 \u0627\u0644\u062E\u0637\u0648\u0627\u062A \u0623\u0648\u0644\u0627\u064B",
  exportStepsGateHint: "\u0644\u0627 \u064A\u0645\u0643\u0646 \u0628\u062F\u0621 \u0627\u0644\u062A\u0635\u062F\u064A\u0631 \u0625\u0644\u0627 \u0628\u0639\u062F \u0625\u0643\u0645\u0627\u0644 \u0627\u0644\u062E\u0637\u0648\u0627\u062A \u0645\u0646 1 \u0625\u0644\u0649 4 \u0644\u0644\u062A\u0623\u0643\u062F \u0645\u0646 \u0645\u0631\u0627\u062C\u0639\u0629 \u062C\u0645\u064A\u0639 \u0627\u0644\u0625\u0639\u062F\u0627\u062F\u0627\u062A.",
  exportReadyLabel: "\u062A\u0645\u062A \u0645\u0631\u0627\u062C\u0639\u0629 \u062C\u0645\u064A\u0639 \u0627\u0644\u0625\u0639\u062F\u0627\u062F\u0627\u062A \u2014 \u0627\u0644\u062A\u0635\u062F\u064A\u0631 \u062C\u0627\u0647\u0632",
  exportStepDone: "\u0645\u0643\u062A\u0645\u0644\u0629",
  exportFullMushafBgNote: "\u0633\u064A\u062A\u0645 \u062A\u0637\u0628\u064A\u0642 \u0627\u0644\u062E\u0644\u0641\u064A\u0627\u062A \u0627\u0644\u0645\u062E\u062A\u0627\u0631\u0629 \u0647\u0646\u0627 \u0639\u0644\u0649 \u062C\u0645\u064A\u0639 \u0633\u0648\u0631 \u0627\u0644\u0645\u0635\u062D\u0641 \u0627\u0644\u0643\u0627\u0645\u0644 (114 \u0633\u0648\u0631\u0629) \u0623\u062B\u0646\u0627\u0621 \u0627\u0644\u062A\u0635\u062F\u064A\u0631.",
  exportServerFilesNote: "\u062A\u064F\u062C\u0647\u064E\u0651\u0632 \u0627\u0644\u0645\u0644\u0641\u0627\u062A \u0639\u0644\u0649 \u0627\u0644\u062E\u0627\u062F\u0645 \u0628\u0633\u0631\u0639\u0629\u060C \u062B\u0645 \u062A\u064F\u062D\u0641\u0638 \u0641\u064A \u0627\u0644\u0645\u062C\u0644\u062F \u0627\u0644\u0630\u064A \u062A\u062E\u062A\u0627\u0631\u0647 \u0623\u0648 \u062A\u064F\u0646\u0632\u064E\u0651\u0644 \u062A\u0644\u0642\u0627\u0626\u064A\u0627\u064B \u0648\u0627\u062D\u062F\u0627\u064B \u062A\u0644\u0648 \u0627\u0644\u0622\u062E\u0631.",
  exportDownloadLabel: "\u062A\u062D\u0645\u064A\u0644",
  exportAspectLabel: "\u0623\u0628\u0639\u0627\u062F \u0627\u0644\u0641\u064A\u062F\u064A\u0648",
  exportAspectVertical: "\u0637\u0648\u0644\u064A 9:16",
  exportAspectHorizontal: "\u0639\u0631\u0636\u064A 16:9",
  welcomeTitle: "\u0645\u0631\u062D\u0628\u0627\u064B \u0628\u0643 \u0641\u064A \u0635\u0627\u0646\u0639 \u0627\u0644\u0641\u064A\u062F\u064A\u0648\u0647\u0627\u062A \u0627\u0644\u0625\u0633\u0644\u0627\u0645\u064A\u0629",
  welcomeSubtitle: "\u0627\u0628\u062F\u0623 \u0643\u0636\u064A\u0641 \u0645\u062D\u0644\u064A \u0641\u0648\u0631\u0627\u064B\u060C \u0623\u0648 \u0623\u0646\u0634\u0626 \u062D\u0633\u0627\u0628\u0627\u064B \u0644\u062D\u0641\u0638 \u0623\u0639\u0645\u0627\u0644\u0643 \u0648\u0627\u0644\u0631\u062C\u0648\u0639 \u0625\u0644\u064A\u0647\u0627.",
  welcomeGuest: "\u0636\u064A\u0641 \u0645\u062D\u0644\u064A",
  welcomeGuestHint: "\u0627\u0633\u062A\u062E\u062F\u0645 \u0627\u0644\u0627\u0633\u062A\u0648\u062F\u064A\u0648 \u0645\u0628\u0627\u0634\u0631\u0629 \u0628\u062F\u0648\u0646 \u062D\u0633\u0627\u0628. \u062A\u064F\u062D\u0641\u0638 \u0623\u0639\u0645\u0627\u0644\u0643 \u0641\u064A \u0647\u0630\u0627 \u0627\u0644\u0645\u062A\u0635\u0641\u062D \u0641\u0642\u0637.",
  welcomeLogin: "\u062A\u0633\u062C\u064A\u0644 \u062F\u062E\u0648\u0644",
  welcomeSignup: "\u0625\u0646\u0634\u0627\u0621 \u062D\u0633\u0627\u0628",
  authUsername: "\u0627\u0644\u0627\u0633\u0645",
  authPassword: "\u0643\u0644\u0645\u0629 \u0627\u0644\u0645\u0631\u0648\u0631",
  authLoginSubmit: "\u062F\u062E\u0648\u0644",
  authSignupSubmit: "\u0625\u0646\u0634\u0627\u0621 \u0627\u0644\u062D\u0633\u0627\u0628",
  authErrorShort: "\u0627\u0644\u0627\u0633\u0645 \u0648\u0643\u0644\u0645\u0629 \u0627\u0644\u0645\u0631\u0648\u0631 \u0645\u0637\u0644\u0648\u0628\u0627\u0646 (\u0643\u0644\u0645\u0629 \u0627\u0644\u0645\u0631\u0648\u0631 4 \u0623\u062D\u0631\u0641 \u0639\u0644\u0649 \u0627\u0644\u0623\u0642\u0644).",
  authErrorExists: "\u064A\u0648\u062C\u062F \u062D\u0633\u0627\u0628 \u0628\u0647\u0630\u0627 \u0627\u0644\u0627\u0633\u0645 \u0628\u0627\u0644\u0641\u0639\u0644 \u0639\u0644\u0649 \u0647\u0630\u0627 \u0627\u0644\u062C\u0647\u0627\u0632.",
  authErrorWrong: "\u0627\u0644\u0627\u0633\u0645 \u0623\u0648 \u0643\u0644\u0645\u0629 \u0627\u0644\u0645\u0631\u0648\u0631 \u063A\u064A\u0631 \u0635\u062D\u064A\u062D\u0629.",
  authErrorNetwork: "\u062A\u0639\u0630\u0631 \u0627\u0644\u0648\u0635\u0648\u0644 \u0625\u0644\u0649 \u0627\u0644\u0633\u064A\u0631\u0641\u0631. \u062A\u062D\u0642\u0642 \u0645\u0646 \u0627\u0644\u0627\u062A\u0635\u0627\u0644 \u062B\u0645 \u0623\u0639\u062F \u0627\u0644\u0645\u062D\u0627\u0648\u0644\u0629.",
  accountBadge: "\u0627\u0644\u062D\u0633\u0627\u0628",
  logoutBtn: "\u062E\u0631\u0648\u062C",
  cloudLibraryNote: "\u0623\u0646\u062A \u062F\u0627\u062E\u0644 \u0628\u062D\u0633\u0627\u0628\u0643 \u2014 \u062A\u0638\u0647\u0631 \u0645\u0643\u062A\u0628\u0629 \u0639\u0645\u0644\u0643 \u0641\u0642\u0637 \u0628\u062F\u0648\u0646 \u0627\u0644\u0645\u0643\u062A\u0628\u0629 \u0627\u0644\u0645\u062D\u0644\u064A\u0629.",
  localLibraryNote: "\u0648\u0636\u0639 \u0627\u0644\u0636\u064A\u0641 \u2014 \u062A\u064F\u062D\u0641\u0638 \u0623\u0639\u0645\u0627\u0644\u0643 \u0645\u062D\u0644\u064A\u0627\u064B \u0641\u064A \u0647\u0630\u0627 \u0627\u0644\u0645\u062A\u0635\u0641\u062D."
};
var DEFAULT_EN = {
  isArabic: false,
  appName: "Islamic Video Maker",
  quranStudio: "Quran Studio",
  hadithStudio: "Hadith Studio",
  savedLibrary: "My Videos",
  exportMp4: "Export MP4",
  exporting: "Exporting...",
  livePreview: "Live Preview",
  dimensions: "Size",
  duration: "Duration",
  playPreview: "Play Preview",
  pausePreview: "Pause",
  prevStep: "Previous",
  nextStep: "Next Step",
  startExport: "Start Export",
  stepOf: "Step",
  step1Quran: "Verses & Reciter",
  step2Bg: "Backgrounds",
  step3Text: "Text & Colors",
  step4Size: "Size & Export",
  step1Hadith: "Hadith Library",
  step2Voice: "Male Narrator",
  step3HadithStyle: "Style & Export",
  qStep1Title: "Step 1: Choose Verses & Reciter",
  qStep1Sub: "Gapless continuous recitation synced precisely to every Ayah in milliseconds",
  modeSingle: "Single Surah",
  modeCustom: "Ordered List",
  modeMulti: "Consecutive Surahs",
  modeFullMushaf: "Full Mushaf",
  searchSurahPlaceholder: "Search by Surah name or number (e.g., Kahf, 18)...",
  selectSurah: "Choose Surah",
  fromSurah: "From Surah",
  toSurah: "To Surah",
  selectAyahRange: "Ayah Range",
  selectAyahThenAdd: "Select Ayahs & add to ordered list",
  fullSurahBtn: "Full Surah",
  ayahUnit: "Ayahs",
  fromAyah: "From Ayah",
  toAyah: "To Ayah",
  addToPlaylist: "Add to Playlist",
  playlistOrder: "Playlist Order",
  playlistHint: "Reorder Surahs before looping",
  playlistEmpty: "Add one or more Surahs to build your playlist",
  reciterLabelPrefix: "Reciter",
  reciterLabelSuffix: "verified reciters (authentic audio)",
  previewVoice: "Sample",
  stopPreview: "Stop",
  repeatTitle: "Loop Recitation & Backgrounds",
  repeatDesc: "Repeats your verses/playlist alongside all selected background clips",
  repeatByCount: "Repeat by Count",
  repeatByDuration: "Repeat by Minutes / Hours",
  once: "1\xD7 Once",
  twice: "2\xD7 Twice",
  times: "times",
  timeSingle: "\xD7",
  customCount: "Custom count:",
  minutesShort: "m",
  hourSingle: "Hour",
  hoursPlural: "Hours",
  originalLabel: "Original",
  customDurationLabel: "Custom length (min):",
  minutesZeroOriginal: "min (0 = Original)",
  loadingVerses: "Loading verses & official timings...",
  versesConnectedNoGap: "verses gapless synced",
  verseWord: "verses",
  qStep2Title: "Step 2: Pure Nature Motion Backgrounds",
  qStep2Sub: "Thousands of calm pure nature videos updating the live preview immediately",
  qStep3Title: "Step 3: Fonts, Colors, Reciter & Translation",
  qStep3Sub: "Choose any color including black, show Sheikh name, and 15 global translations",
  qStep4Title: "Step 4: Video Size & Export",
  qStep4Sub: "Pick from 8 ready aspect ratios for every social platform",
  exportFinalMp4: "Export Final Video (MP4)",
  hStep1Title: "Step 1: Verified Hadith Encyclopedia",
  hStep1Sub: "Over 50,000 authentic Hadiths from 17 classic Sunni books with narrator transitions",
  sourceBookLabel: "Collection / Book",
  hSearchPlaceholder: "Search Arabic keyword: \u0627\u0644\u0635\u0628\u0631\u060C \u0627\u0644\u0635\u062F\u0642...",
  searchBtn: "Search",
  searchingBtn: "Searching...",
  randomBtn: "Random",
  hadithCountFound: "Matching Hadiths:",
  hadithWord: "Hadiths",
  addAfterPrevHint: "Click to append after previous Hadith",
  loadingHadithList: "Loading authentic Hadith books...",
  noHadithFound: "No matching Hadiths found. Try another keyword.",
  addAgain: "Add Again",
  addAfter: "Add",
  prevPage: "Prev",
  nextPage: "Next",
  pageWord: "Page",
  ofWord: "of",
  hadithQueueTitle: "Hadith Sequence",
  addHadithPrompt: "Add a Hadith above to get started.",
  separatorToggle: "Spoken & Visual Hadith Separator",
  separatorPreview: "Preview Voice",
  separatorDesc: 'Speaks an elegant golden transition screen between each Hadith (e.g. "Now the Second Hadith").',
  sepStyleIntro: "Now the 2nd Hadith",
  sepStyleSimple: "The 2nd Hadith",
  sepStyleNumbered: "Hadith No. 2",
  sepIncludeFirst: 'Also announce "The First Hadith" at the start',
  hStep2Title: "Step 2: Free-Forever Arabic Male Voices (Edge TTS)",
  hStep2Sub: "8 crisp Arabic male voices \u2014 smooth full-hadith narration with zero subscription",
  chooseMaleNarrator: "Select Male Narrator",
  preparingMaleVoice: "Preparing male voice...",
  stopVoicePreview: "Stop Preview",
  previewMaleVoice: "Preview Selected Narrator",
  speechSpeedLabel: "Narration Speed",
  speedSlow: "Slow",
  speedMedium: "Medium",
  speedFast: "Fast",
  ambientLabel: "Optional Soft Nature Ambience",
  ambientNone: "None",
  ambientRain: "Light Rain",
  ambientWind: "Gentle Wind",
  hTabBg: "Backgrounds",
  hTabFont: "Fonts & Colors",
  hTabSize: "Size & Export",
  exportHadithMp4: "Export Hadith Video (MP4)",
  bgSearchPlaceholder: "Search: rain, waterfall, ocean, sky, night, forest, desert...",
  bgHalalNote: "Backgrounds are auto-filtered: pure nature only \u2014 no people, women, music, non-Islamic symbols, or forbidden animals.",
  bgTypeVideo: "Motion Videos",
  bgTypeAll: "All",
  bgTypeImage: "Nature Photos",
  bgLoopTitle: "Background Playback & Loop Mode (up to 20h)",
  bgLoopRotate: "Continuous Rotation (up to 20h)",
  bgLoopRotateDesc: "Smoothly cycles through selected scenes continuously",
  bgLoopFull: "Full-to-Full (No Repeat)",
  bgLoopFullDesc: "Plays each chosen video clip in full from start to finish in order without cutting or repeating",
  bgLoopExtend: "Auto-Extend by Scene Count",
  bgLoopExtendDesc: "Distributes selected clips evenly across the full video length",
  bgLoopSingle: "Single Background Hold",
  bgLoopSingleDesc: "Stays calmly on one chosen scene until the end",
  overlayDarknessLabel: "Background Darkening for Clarity",
  add20Random: "Add 20 Random Videos",
  selectAllVisible: "Select All Shown",
  availableDirectly: "Loaded directly:",
  selectedForLoop: "Selected:",
  videoLabel: "Video",
  photoLabel: "Photo",
  secUnit: "s",
  quranFontLabel: "Quranic Font",
  hadithFontLabel: "Hadith Font",
  fontSizeLabel: "Font Size",
  verseTextColorLabel: "Verse Text Color",
  hadithTextColorLabel: "Hadith Text Color",
  metaColorQuranLabel: "Surah, Ayah & Reciter Name Color",
  metaColorHadithLabel: "Book, Slide & Narrator Label Color",
  translationColorLabel: "Translation Text Color",
  narratorGradeColorLabel: "Companion & Grade Color",
  customColor: "Custom",
  textPosLabel: "Text Position on Screen",
  posTop: "Top",
  posCenter: "Center",
  posBottom: "Bottom",
  toggleShadow: "Add Text Drop Shadow",
  toggleStroke: "Add Outer Text Stroke",
  toggleCornerQuran: "Show Surah & Ayah Number in Corner",
  toggleCornerHadith: "Show Book & Slide Number in Corner",
  toggleReciterQuran: "Show Sheikh Reciter Name on Video",
  toggleReciterHadith: "Show Male Narrator Name on Video",
  toggleTranslation: "Show Translation Below Arabic Verse",
  translationLangLabel: "Translation Language (15 World Languages)",
  preparingAudio: "Preparing audio...",
  videoBadge: "Video",
  photoBadge: "Photo",
  separatorBadge: "Separator",
  exportModalTitle: "Export Final Video (MP4)",
  exportModalDesc: "Video is rendered locally in your browser using smart chunked processing for long sessions.",
  exportQualityLabel: "Export Resolution",
  q1080: "1080p Full HD",
  q720: "720p Faster Export",
  cancelBtn: "Cancel",
  startProcessingMp4: "Start MP4 Export",
  stopCancelExport: "Stop & Cancel Export",
  percentLabel: "Progress:",
  chunksLabel: "Chunks:",
  etaLabel: "Remaining:",
  closeBtn: "Close",
  downloadFinalMp4: "Download Final MP4",
  exportPartsIntro: "Long content is exported as separate MP4 files ({count} files) \u2014 one file per surah \u2014 saved one after another instead of one huge file.",
  exportPartsFilenamesNote: "You can choose a folder to save all files into; otherwise each file downloads automatically as soon as it finishes.",
  exportLayoutLabel: "Save mode",
  exportLayoutSeparateTitle: "One file per surah",
  exportLayoutSeparateHint: "{count} MP4 files \u2014 each surah is named after itself (e.g. \u0633\u0648\u0631\u0629 \u0627\u0644\u0641\u0627\u062A\u062D\u0629.mp4) and downloads as soon as it finishes",
  exportLayoutMergedTitle: "Merged files (several surahs per file)",
  exportLayoutMergedHint: "{count} files only \u2014 each file joins several consecutive surahs (about 30 minutes each)",
  exportLayoutMergedSummary: "{count} MP4 files will be created, each joining several complete surahs with their written recitation \u2014 saved one after another.",
  exportLayoutSingleTitle: "One complete video",
  exportLayoutSingleHint: "A single MP4 with all content ({size})",
  exportLayoutSingleBlockedHint: 'Not available: the estimated size ({size}) is beyond what the browser can build safely \u2014 use "Merged files" or "One file per surah"',
  exportLayoutSingleSummary: "A single MP4 with all selected surahs and their written recitation ({size}) will be created. Keep the page open until merging finishes.",
  exportPartsCounterLabel: "Files:",
  exportCompletedPartsLabel: "Completed files:",
  exportLongWarning: "Heads-up: very long exports (such as the full Mushaf) take several minutes on the server, so keep the page open until done. You can also export a specific range for a faster result.",
  exportSavedToFolderLabel: "Saved files to folder:",
  exportAutoDownloadsNote: "Each file started downloading automatically when it finished. If the browser blocked multiple downloads, allow them from the address bar.",
  exportCloudFilesNote: "The files are ready on the cloud server for direct download and are removed automatically after 24 hours \u2014 download each file from the list below.",
  exportLatestFileLabel: "Download latest file: {name}",
  exportMultipartDoneTitle: "Export complete: {count} MP4 files",
  retryBtn: "Retry",
  exportCancelledMsg: "Export cancelled",
  savedDrawerTitle: "Locally Saved Videos",
  noSavedVideos: "No locally saved videos yet.",
  noSavedVideosHint: "All exported videos appear here automatically for re-download.",
  downloadShort: "Download",
  savedLocallyNote: "Videos are stored locally in your browser.",
  exportNativeDesc: "Video is processed on the server with native FFmpeg (tens of times faster than the browser), including exporting the full Mushaf as one MP4 file.",
  exportNativeBadge: "Ultra-fast export \u2014 native server-side FFmpeg engine",
  exportCloudDesc: "The video is rendered in the background on free GitHub Actions servers, so the site stays fast on your phone and the direct download button appears as soon as the export finishes.",
  exportCloudBadge: "Cloud background export \u2014 GitHub Actions",
  exportStepsGateTitle: "Complete the steps first",
  exportStepsGateHint: "Export unlocks only after completing steps 1 to 4 so every setting is verified.",
  exportReadyLabel: "All settings reviewed \u2014 ready to export",
  exportStepDone: "Done",
  exportFullMushafBgNote: "The backgrounds chosen here are applied to all 114 surahs of the full Mushaf during export.",
  exportServerFilesNote: "Files are prepared fast on the server, then saved into your chosen folder or downloaded one after another.",
  exportDownloadLabel: "Download",
  exportAspectLabel: "Video size",
  exportAspectVertical: "Vertical 9:16",
  exportAspectHorizontal: "Horizontal 16:9",
  welcomeTitle: "Welcome to Islamic Video Maker",
  welcomeSubtitle: "Start instantly as a local guest, or create an account to keep your work.",
  welcomeGuest: "Local guest",
  welcomeGuestHint: "Use the studio right away with no account. Work is saved in this browser only.",
  welcomeLogin: "Log in",
  welcomeSignup: "Create account",
  authUsername: "Name",
  authPassword: "Password",
  authLoginSubmit: "Log in",
  authSignupSubmit: "Create account",
  authErrorShort: "Name and password are required (password at least 4 characters).",
  authErrorExists: "An account with this name already exists on this device.",
  authErrorWrong: "Incorrect name or password.",
  authErrorNetwork: "Could not reach the server. Check your connection and try again.",
  accountBadge: "Account",
  logoutBtn: "Log out",
  cloudLibraryNote: "You are signed in \u2014 only your work library is shown, no local library.",
  localLibraryNote: "Guest mode \u2014 your work is saved locally in this browser."
};
function mergeEn(patch) {
  return { ...DEFAULT_EN, ...patch };
}
var TRANSLATIONS = {
  ar: DEFAULT_AR,
  en: DEFAULT_EN,
  tr: mergeEn({
    appName: "\u0130slami Video Olu\u015Fturucu",
    quranStudio: "Kur\u2019an St\xFCdyosu",
    hadithStudio: "Hadis St\xFCdyosu",
    savedLibrary: "Videolar\u0131m",
    exportMp4: "MP4 \u0130ndir",
    exporting: "\u0130ndiriliyor...",
    livePreview: "Canl\u0131 \xD6nizleme",
    dimensions: "Boyut",
    duration: "S\xFCre",
    playPreview: "Oynat",
    pausePreview: "Duraklat",
    prevStep: "\xD6nceki",
    nextStep: "Sonraki",
    startExport: "D\u0131\u015Fa Aktar",
    stepOf: "Ad\u0131m",
    step1Quran: "Ayet & Haf\u0131z",
    step2Bg: "Arka Plan",
    step3Text: "Metin & Renk",
    step4Size: "Boyut & \u0130ndir",
    step1Hadith: "Hadisler",
    step2Voice: "Erkek Ses",
    step3HadithStyle: "Stil & Boyut",
    qStep1Title: "Ad\u0131m 1: Ayet ve Haf\u0131z Se\xE7imi",
    qStep1Sub: "Her ayetle milisaniye hassasiyetinde kesintisiz tilavet senkronizasyonu",
    modeSingle: "Tek Sure",
    modeCustom: "S\u0131ral\u0131 Liste",
    modeMulti: "Ard\u0131\u015F\u0131k Sureler",
    modeFullMushaf: "T\xFCm Mushaf",
    searchSurahPlaceholder: "Sure ad\u0131 veya numaras\u0131 ara (\xF6rn. Kehf, 18)...",
    selectSurah: "Sure Se\xE7in",
    fromSurah: "Ba\u015Flang\u0131\xE7 Suresi",
    toSurah: "Biti\u015F Suresi",
    selectAyahRange: "Ayet Aral\u0131\u011F\u0131",
    selectAyahThenAdd: "Ayetleri se\xE7ip s\u0131raya ekleyin",
    fullSurahBtn: "T\xFCm Sure",
    ayahUnit: "Ayet",
    fromAyah: "Ba\u015Flang\u0131\xE7 Ayeti",
    toAyah: "Biti\u015F Ayeti",
    addToPlaylist: "Listeye Ekle",
    playlistOrder: "Oynatma S\u0131ras\u0131",
    playlistHint: "Tekrarlamadan \xF6nce sureleri s\u0131ralay\u0131n",
    playlistEmpty: "Listenizi olu\u015Fturmak i\xE7in bir veya daha fazla sure ekleyin",
    reciterLabelPrefix: "Haf\u0131z / Kari",
    reciterLabelSuffix: "onayl\u0131 k\u0131raat",
    previewVoice: "Sesi Dene",
    stopPreview: "Durdur",
    repeatTitle: "Tilavet ve Arka Plan Tekrar\u0131",
    repeatDesc: "Ayetleri veya sure listesini se\xE7ili arka plan videolar\u0131yla birlikte tekrarlar",
    repeatByCount: "Tekrar Say\u0131s\u0131na G\xF6re",
    repeatByDuration: "Dakika / Saate G\xF6re",
    once: "1 Kez",
    twice: "2 Kez",
    times: "Kez",
    timeSingle: "Kez",
    customCount: "\xD6zel say\u0131:",
    minutesShort: "dk",
    hourSingle: "Saat",
    hoursPlural: "Saat",
    originalLabel: "Orijinal",
    customDurationLabel: "\xD6zel s\xFCre (dk):",
    minutesZeroOriginal: "dk (0 = Orijinal)",
    loadingVerses: "Ayetler ve resmi zamanlamalar y\xFCkleniyor...",
    versesConnectedNoGap: "kesintisiz ayet",
    verseWord: "ayet",
    qStep2Title: "Ad\u0131m 2: Huzurlu Do\u011Fa Hareketli Arka Planlar",
    qStep2Sub: "Binlerce sakin do\u011Fa videosu canl\u0131 \xF6nizlemede an\u0131nda g\xF6r\xFCn\xFCr",
    qStep3Title: "Ad\u0131m 3: Yaz\u0131 Tipi, Renkler, Haf\u0131z Ad\u0131 ve Meal",
    qStep3Sub: "Siyah dahil istedi\u011Finiz rengi se\xE7in, haf\u0131z ad\u0131n\u0131 ve 15 dilde meal ekleyin",
    qStep4Title: "Ad\u0131m 4: Video Boyutu ve D\u0131\u015Fa Aktarma",
    qStep4Sub: "T\xFCm sosyal platformlar i\xE7in 8 haz\u0131r en-boy oran\u0131",
    exportFinalMp4: "Son Videoyu \u0130ndir (MP4)",
    hStep1Title: "Ad\u0131m 1: G\xFCvenilir Hadis K\xFClliyat\u0131",
    hStep1Sub: "17 muteber S\xFCnni kitaptan 50.000\u2019den fazla sahih hadis ve sesli ge\xE7i\u015F",
    sourceBookLabel: "Kaynak / Kitap",
    hSearchPlaceholder: "Arap\xE7a kelime ara: \u0627\u0644\u0635\u0628\u0631\u060C \u0627\u0644\u0635\u062F\u0642...",
    searchBtn: "Ara",
    searchingBtn: "Aran\u0131yor...",
    randomBtn: "Rastgele",
    hadithCountFound: "Bulunan Hadis Say\u0131s\u0131:",
    hadithWord: "Hadis",
    addAfterPrevHint: "\xD6nceki hadisten sonra eklemek i\xE7in t\u0131klay\u0131n",
    loadingHadithList: "Hadis kitaplar\u0131 y\xFCkleniyor...",
    noHadithFound: "E\u015Fle\u015Fen hadis bulunamad\u0131.",
    addAgain: "Tekrar Ekle",
    addAfter: "Ekle",
    prevPage: "\xD6nceki",
    nextPage: "Sonraki",
    pageWord: "Sayfa",
    ofWord: "/",
    hadithQueueTitle: "Hadis S\u0131ras\u0131",
    addHadithPrompt: "Ba\u015Flamak i\xE7in yukar\u0131dan hadis ekleyin.",
    separatorToggle: "Hadisler Aras\u0131 Sesli ve G\xF6rsel Ay\u0131r\u0131c\u0131",
    separatorPreview: "\xD6rnek Dinle",
    separatorDesc: 'Her hadisten \xF6nce alt\u0131n ge\xE7i\u015F kart\u0131 ve sesli anons ekler ("\u015Eimdi \u0130kinci Hadis").',
    sepStyleIntro: "\u015Eimdi 2. Hadis",
    sepStyleSimple: "\u0130kinci Hadis",
    sepStyleNumbered: "Hadis No: 2",
    sepIncludeFirst: '\u0130lk hadisin ba\u015F\u0131nda da "Birinci Hadis" anonsunu ekle',
    hStep2Title: "Ad\u0131m 2: \xDCcretsiz Arap\xE7a Erkek Sesler (Edge TTS)",
    hStep2Sub: "Ak\u0131c\u0131 tam hadis okumas\u0131 sunan 8 Arap\xE7a erkek ses",
    chooseMaleNarrator: "Erkek Seslendirmeni Se\xE7in",
    preparingMaleVoice: "Ses haz\u0131rlan\u0131yor...",
    stopVoicePreview: "\xD6nizlemeyi Durdur",
    previewMaleVoice: "Se\xE7ili Sesi Dinle",
    speechSpeedLabel: "Okuma H\u0131z\u0131",
    speedSlow: "Yava\u015F",
    speedMedium: "Orta",
    speedFast: "H\u0131zl\u0131",
    ambientLabel: "\u0130ste\u011Fe Ba\u011Fl\u0131 Do\u011Fa Ambiyans\u0131",
    ambientNone: "Yok",
    ambientRain: "Hafif Ya\u011Fmur",
    ambientWind: "Sakin R\xFCzgar",
    hTabBg: "Arka Plan",
    hTabFont: "Yaz\u0131 & Renk",
    hTabSize: "Boyut & MP4",
    exportHadithMp4: "Hadis Videosunu \u0130ndir (MP4)",
    bgSearchPlaceholder: "Ara: ya\u011Fmur, \u015Felale, deniz, g\xF6ky\xFCz\xFC, gece, orman...",
    bgTypeVideo: "Hareketli Video",
    bgTypeAll: "T\xFCm\xFC",
    bgTypeImage: "Do\u011Fa Foto\u011Fraf\u0131",
    bgLoopTitle: "Arka Plan Oynatma ve D\xF6ng\xFC Modu (20 saate kadar)",
    bgLoopRotate: "S\xFCrekli D\xF6ng\xFC (20 saate kadar)",
    bgLoopRotateDesc: "Se\xE7ilen sahneler aras\u0131nda kesintisiz ve s\u0131n\u0131rs\u0131z ge\xE7i\u015F yapar",
    bgLoopFull: "Tamdan Tama (Tekrars\u0131z)",
    bgLoopFullDesc: "Se\xE7ti\u011Finiz her videoyu ba\u015F\u0131ndan sonuna kadar kesmeden ve tekrarlamadan s\u0131rayla oynat\u0131r",
    bgLoopExtend: "Sahne Say\u0131s\u0131na G\xF6re Uzat",
    bgLoopExtendDesc: "Se\xE7ilen klipleri t\xFCm video s\xFCresine e\u015Fit da\u011F\u0131t\u0131r",
    bgLoopSingle: "Tek Arka Planda Kal",
    bgLoopSingleDesc: "Sonuna kadar sakin tek bir sahnede kal\u0131r",
    overlayDarknessLabel: "Metin Netli\u011Fi \u0130\xE7in Arka Plan Karartma",
    add20Random: "20 Rastgele Video Ekle",
    selectAllVisible: "G\xF6r\xFCn\xFCr Olanlar\u0131 Se\xE7",
    availableDirectly: "Haz\u0131r k\xFCt\xFCphane:",
    selectedForLoop: "Se\xE7ili:",
    videoLabel: "Video",
    photoLabel: "Foto\u011Fraf",
    secUnit: "sn",
    quranFontLabel: "Kur\u2019an Yaz\u0131 Tipi",
    hadithFontLabel: "Hadis Yaz\u0131 Tipi",
    fontSizeLabel: "Yaz\u0131 Boyutu",
    verseTextColorLabel: "Ayet Metni Rengi",
    hadithTextColorLabel: "Hadis Metni Rengi",
    metaColorQuranLabel: "Sure, Ayet & Haf\u0131z Ad\u0131 Rengi",
    metaColorHadithLabel: "Kitap, Slayt & Ravi Rengi",
    translationColorLabel: "Meal Metni Rengi",
    narratorGradeColorLabel: "Sahabi & S\u0131hhat Rengi",
    customColor: "\xD6zel",
    textPosLabel: "Ekrandaki Metin Konumu",
    posTop: "\xDCst",
    posCenter: "Orta",
    posBottom: "Alt",
    toggleShadow: "Okunabilirlik \u0130\xE7in Metin G\xF6lgesi",
    toggleStroke: "D\u0131\u015F \xC7er\xE7eve \xC7izgisi (Stroke)",
    toggleCornerQuran: "K\xF6\u015Fede Sure & Ayet Numaras\u0131n\u0131 G\xF6ster",
    toggleCornerHadith: "K\xF6\u015Fede Kitap & Slayt Numaras\u0131n\u0131 G\xF6ster",
    toggleReciterQuran: "Videoda Haf\u0131z Ad\u0131n\u0131 G\xF6ster",
    toggleReciterHadith: "Videoda Seslendirmen Ad\u0131n\u0131 G\xF6ster",
    toggleTranslation: "Arap\xE7a Ayetin Alt\u0131nda Meal G\xF6ster",
    translationLangLabel: "Meal Dili (15 D\xFCnya Dili)",
    preparingAudio: "Ses haz\u0131rlan\u0131yor...",
    videoBadge: "Video",
    photoBadge: "Foto\u011Fraf",
    separatorBadge: "Ge\xE7i\u015F",
    exportModalTitle: "Son Videoyu D\u0131\u015Fa Aktar (MP4)",
    exportModalDesc: "Video taray\u0131c\u0131n\u0131zda ak\u0131ll\u0131 par\xE7al\u0131 i\u015Fleme ile yerel olarak olu\u015Fturulur.",
    exportQualityLabel: "\xC7\xF6z\xFCn\xFCrl\xFCk",
    q1080: "1080p Full HD",
    q720: "720p H\u0131zl\u0131",
    cancelBtn: "\u0130ptal",
    startProcessingMp4: "MP4 \u0130\u015Flemeyi Ba\u015Flat",
    stopCancelExport: "Durdur ve \u0130ptal Et",
    percentLabel: "\u0130lerleme:",
    chunksLabel: "Par\xE7a:",
    etaLabel: "Kalan:",
    closeBtn: "Kapat",
    downloadFinalMp4: "MP4 Videoyu \u0130ndir",
    retryBtn: "Tekrar Dene",
    exportCancelledMsg: "D\u0131\u015Fa aktarma iptal edildi",
    savedDrawerTitle: "Yerel Kay\u0131tl\u0131 Videolar\u0131m",
    noSavedVideos: "Hen\xFCz kay\u0131tl\u0131 video yok.",
    noSavedVideosHint: "D\u0131\u015Fa aktar\u0131lan t\xFCm videolar burada otomatik g\xF6r\xFCn\xFCr.",
    downloadShort: "\u0130ndir",
    savedLocallyNote: "Videolar taray\u0131c\u0131n\u0131zda yerel olarak saklan\u0131r.",
    exportCloudDesc: "Video, \xFCcretsiz GitHub Actions sunucular\u0131nda arka planda olu\u015Fturulur; site telefonunuzda h\u0131zl\u0131 kal\u0131r ve d\u0131\u015Fa aktarma biter bitmez do\u011Frudan indirme d\xFC\u011Fmesi g\xF6r\xFCn\xFCr.",
    exportCloudBadge: "Bulut arka plan d\u0131\u015Fa aktarma \u2014 GitHub Actions",
    exportCloudFilesNote: "Dosyalar do\u011Frudan indirme i\xE7in bulut sunucusunda haz\u0131r ve 24 saat sonra otomatik silinir \u2014 her dosyay\u0131 a\u015Fa\u011F\u0131daki listeden indirin."
  }),
  ur: mergeEn({
    isArabic: false,
    appName: "\u0627\u0633\u0644\u0627\u0645\u06CC \u0648\u06CC\u0688\u06CC\u0648 \u0645\u06CC\u06A9\u0631",
    quranStudio: "\u0642\u0631\u0622\u0646 \u0627\u0633\u0679\u0648\u0688\u06CC\u0648",
    hadithStudio: "\u062D\u062F\u06CC\u062B \u0627\u0633\u0679\u0648\u0688\u06CC\u0648",
    savedLibrary: "\u0645\u06CC\u0631\u06CC \u0648\u06CC\u0688\u06CC\u0648\u0632",
    exportMp4: "MP4 \u0628\u0631\u0622\u0645\u062F",
    exporting: "\u0628\u0631\u0622\u0645\u062F \u062C\u0627\u0631\u06CC...",
    livePreview: "\u0628\u0631\u0627\u06C1 \u0631\u0627\u0633\u062A \u067E\u06CC\u0634 \u0645\u0646\u0638\u0631",
    dimensions: "\u0633\u0627\u0626\u0632",
    duration: "\u062F\u0648\u0631\u0627\u0646\u06CC\u06C1",
    playPreview: "\u067E\u0644\u06D2 \u06A9\u0631\u06CC\u06BA",
    pausePreview: "\u0648\u0642\u0641\u06C1",
    prevStep: "\u067E\u0686\u06BE\u0644\u0627",
    nextStep: "\u0627\u06AF\u0644\u0627 \u0645\u0631\u062D\u0644\u06C1",
    startExport: "\u0628\u0631\u0622\u0645\u062F \u0634\u0631\u0648\u0639",
    stepOf: "\u0645\u0631\u062D\u0644\u06C1",
    step1Quran: "\u0622\u06CC\u0627\u062A \u0648 \u0642\u0627\u0631\u06CC",
    step2Bg: "\u067E\u0633 \u0645\u0646\u0638\u0631",
    step3Text: "\u062E\u0637 \u0648 \u0631\u0646\u06AF",
    step4Size: "\u0633\u0627\u0626\u0632 \u0648 \u0628\u0631\u0622\u0645\u062F",
    step1Hadith: "\u062D\u062F\u06CC\u062B \u0644\u0627\u0626\u0628\u0631\u06CC\u0631\u06CC",
    step2Voice: "\u0645\u0631\u062F\u0627\u0646\u06C1 \u0622\u0648\u0627\u0632",
    step3HadithStyle: "\u0627\u0633\u0679\u0627\u0626\u0644 \u0648 \u0633\u0627\u0626\u0632",
    qStep1Title: "\u0645\u0631\u062D\u0644\u06C1 1: \u0622\u06CC\u0627\u062A \u0627\u0648\u0631 \u0642\u0627\u0631\u06CC \u0645\u0646\u062A\u062E\u0628 \u06A9\u0631\u06CC\u06BA",
    modeSingle: "\u0645\u062E\u0635\u0648\u0635 \u0633\u0648\u0631\u06C1",
    modeCustom: "\u062A\u0631\u062A\u06CC\u0628 \u0648\u0627\u0631 \u0641\u06C1\u0631\u0633\u062A",
    modeMulti: "\u0645\u0633\u0644\u0633\u0644 \u0633\u0648\u0631\u062A\u06CC\u06BA",
    modeFullMushaf: "\u0645\u06A9\u0645\u0644 \u0642\u0631\u0622\u0646",
    selectSurah: "\u0633\u0648\u0631\u06C1 \u0645\u0646\u062A\u062E\u0628 \u06A9\u0631\u06CC\u06BA",
    fromAyah: "\u0622\u06CC\u062A \u0646\u0645\u0628\u0631 \u0633\u06D2",
    toAyah: "\u0622\u06CC\u062A \u0646\u0645\u0628\u0631 \u062A\u06A9",
    fullSurahBtn: "\u0645\u06A9\u0645\u0644 \u0633\u0648\u0631\u06C1",
    previewVoice: "\u0622\u0648\u0627\u0632 \u0633\u0646\u06CC\u06BA",
    stopPreview: "\u0628\u0646\u062F \u06A9\u0631\u06CC\u06BA",
    repeatByCount: "\u062A\u0639\u062F\u0627\u062F \u06A9\u06D2 \u0645\u0637\u0627\u0628\u0642 \u062A\u06A9\u0631\u0627\u0631",
    repeatByDuration: "\u0645\u0646\u0679 \u0627\u0648\u0631 \u06AF\u06BE\u0646\u0679\u0648\u06BA \u06A9\u06D2 \u0645\u0637\u0627\u0628\u0642",
    separatorToggle: "\u0627\u062D\u0627\u062F\u06CC\u062B \u06A9\u06D2 \u062F\u0631\u0645\u06CC\u0627\u0646 \u0635\u0648\u062A\u06CC \u0648 \u0628\u0635\u0631\u06CC \u0641\u0627\u0635\u0644",
    exportFinalMp4: "\u062D\u062A\u0645\u06CC \u0648\u06CC\u0688\u06CC\u0648 \u0628\u0631\u0622\u0645\u062F \u06A9\u0631\u06CC\u06BA (MP4)"
  }),
  es: mergeEn({
    appName: "Creador de Videos Isl\xE1micos",
    quranStudio: "Estudio del Cor\xE1n",
    hadithStudio: "Estudio de Hadices",
    savedLibrary: "Mis Videos",
    exportMp4: "Exportar MP4",
    exporting: "Exportando...",
    livePreview: "Vista Previa en Vivo",
    dimensions: "Tama\xF1o",
    duration: "Duraci\xF3n",
    playPreview: "Reproducir",
    pausePreview: "Pausa",
    prevStep: "Anterior",
    nextStep: "Siguiente",
    startExport: "Exportar",
    stepOf: "Paso",
    step1Quran: "Aleyas y Recitador",
    step2Bg: "Fondos",
    step3Text: "Texto y Color",
    step4Size: "Tama\xF1o y Exportar",
    step1Hadith: "Biblioteca Hadiz",
    step2Voice: "Voz Masculina",
    step3HadithStyle: "Estilo y Tama\xF1o",
    qStep1Title: "Paso 1: Elegir Aleyas y Recitador",
    modeSingle: "Sura \xDAnica",
    modeCustom: "Lista Ordenada",
    modeMulti: "Suras Seguidas",
    modeFullMushaf: "Cor\xE1n Completo",
    selectSurah: "Elegir Sura",
    previewVoice: "Probar Voz",
    repeatByCount: "Repetir por Veces",
    repeatByDuration: "Repetir por Duraci\xF3n",
    bgLoopFull: "Completo a Completo (Sin Repetir)",
    separatorToggle: "Separador Visual y de Voz entre Hadices",
    exportFinalMp4: "Exportar Video Final (MP4)"
  }),
  fr: mergeEn({
    appName: "Cr\xE9ateur de Vid\xE9os Islamiques",
    quranStudio: "Studio Coran",
    hadithStudio: "Studio Hadiths",
    savedLibrary: "Mes Vid\xE9os",
    exportMp4: "Exporter MP4",
    exporting: "Export...",
    livePreview: "Aper\xE7u en Direct",
    dimensions: "Format",
    duration: "Dur\xE9e",
    playPreview: "Lire",
    pausePreview: "Pause",
    prevStep: "Pr\xE9c\xE9dent",
    nextStep: "Suivant",
    startExport: "Exporter",
    stepOf: "\xC9tape",
    step1Quran: "Versets & R\xE9citateur",
    step2Bg: "Arri\xE8re-plans",
    step3Text: "Texte & Couleur",
    step4Size: "Format & Export",
    step1Hadith: "Hadiths",
    step2Voice: "Voix Masculine",
    step3HadithStyle: "Style & Format",
    qStep1Title: "\xC9tape 1 : Choisir les Versets & R\xE9citateur",
    modeSingle: "Sourate Unique",
    modeCustom: "Liste Ordonn\xE9e",
    modeMulti: "Sourates Suivies",
    modeFullMushaf: "Coran Complet",
    selectSurah: "Choisir Sourate",
    previewVoice: "\xC9couter",
    repeatByCount: "R\xE9p\xE9ter par Nombre",
    repeatByDuration: "R\xE9p\xE9ter par Dur\xE9e",
    bgLoopFull: "Complet sans R\xE9p\xE9tition",
    separatorToggle: "S\xE9parateur Vocal & Visuel entre Hadiths",
    exportFinalMp4: "Exporter la Vid\xE9o Finale (MP4)"
  }),
  id: mergeEn({
    appName: "Pembuat Video Islami",
    quranStudio: "Studio Al-Qur\u2019an",
    hadithStudio: "Studio Hadits",
    savedLibrary: "Video Saya",
    exportMp4: "Ekspor MP4",
    exporting: "Mengekspor...",
    livePreview: "Pratinjau Langsung",
    dimensions: "Ukuran",
    duration: "Durasi",
    playPreview: "Putar",
    pausePreview: "Jeda",
    prevStep: "Sebelumnya",
    nextStep: "Berikutnya",
    startExport: "Mulai Ekspor",
    stepOf: "Langkah",
    step1Quran: "Ayat & Qari",
    step2Bg: "Latar",
    step3Text: "Teks & Warna",
    step4Size: "Ukuran & Ekspor",
    step1Hadith: "Daftar Hadits",
    step2Voice: "Suara Pria",
    step3HadithStyle: "Gaya & Ukuran",
    qStep1Title: "Langkah 1: Pilih Ayat & Qari",
    modeSingle: "Satu Surah",
    modeCustom: "Daftar Urutan",
    modeMulti: "Surah Berurutan",
    modeFullMushaf: "Mushaf Lengkap",
    selectSurah: "Pilih Surah",
    previewVoice: "Coba Suara",
    bgLoopFull: "Penuh Tanpa Ulang",
    separatorToggle: "Pemisah Suara & Layar Antar Hadits",
    exportFinalMp4: "Ekspor Video Akhir (MP4)"
  }),
  de: mergeEn({
    appName: "Islamischer Video-Ersteller",
    quranStudio: "Koran-Studio",
    hadithStudio: "Hadith-Studio",
    savedLibrary: "Meine Videos",
    exportMp4: "MP4 Export",
    exporting: "Exportiere...",
    livePreview: "Live-Vorschau",
    dimensions: "Format",
    duration: "Dauer",
    playPreview: "Abspielen",
    pausePreview: "Pause",
    prevStep: "Zur\xFCck",
    nextStep: "Weiter",
    startExport: "Exportieren",
    stepOf: "Schritt",
    step1Quran: "Verse & Rezitator",
    step2Bg: "Hintergr\xFCnde",
    step3Text: "Text & Farbe",
    step4Size: "Format & Export",
    step1Hadith: "Hadithe",
    step2Voice: "M\xE4nnerstimme",
    step3HadithStyle: "Stil & Format"
  }),
  ru: mergeEn({
    appName: "\u0418\u0441\u043B\u0430\u043C\u0441\u043A\u0438\u0439 \u0412\u0438\u0434\u0435\u043E\u0440\u0435\u0434\u0430\u043A\u0442\u043E\u0440",
    quranStudio: "\u0421\u0442\u0443\u0434\u0438\u044F \u041A\u043E\u0440\u0430\u043D\u0430",
    hadithStudio: "\u0421\u0442\u0443\u0434\u0438\u044F \u0425\u0430\u0434\u0438\u0441\u043E\u0432",
    savedLibrary: "\u041C\u043E\u0438 \u0432\u0438\u0434\u0435\u043E",
    exportMp4: "\u042D\u043A\u0441\u043F\u043E\u0440\u0442 MP4",
    exporting: "\u042D\u043A\u0441\u043F\u043E\u0440\u0442...",
    livePreview: "\u041F\u0440\u0435\u0434\u043F\u0440\u043E\u0441\u043C\u043E\u0442\u0440",
    dimensions: "\u0420\u0430\u0437\u043C\u0435\u0440",
    duration: "\u0414\u043B\u0438\u0442\u0435\u043B\u044C\u043D\u043E\u0441\u0442\u044C",
    playPreview: "\u0418\u0433\u0440\u0430\u0442\u044C",
    pausePreview: "\u041F\u0430\u0443\u0437\u0430",
    prevStep: "\u041D\u0430\u0437\u0430\u0434",
    nextStep: "\u0414\u0430\u043B\u0435\u0435",
    startExport: "\u042D\u043A\u0441\u043F\u043E\u0440\u0442",
    stepOf: "\u0428\u0430\u0433",
    step1Quran: "\u0410\u044F\u0442\u044B \u0438 \u0447\u0442\u0435\u0446",
    step2Bg: "\u0424\u043E\u043D\u044B",
    step3Text: "\u0422\u0435\u043A\u0441\u0442 \u0438 \u0446\u0432\u0435\u0442",
    step4Size: "\u0420\u0430\u0437\u043C\u0435\u0440 \u0438 MP4",
    step1Hadith: "\u0425\u0430\u0434\u0438\u0441\u044B",
    step2Voice: "\u041C\u0443\u0436\u0441\u043A\u043E\u0439 \u0433\u043E\u043B\u043E\u0441",
    step3HadithStyle: "\u0421\u0442\u0438\u043B\u044C \u0438 \u0440\u0430\u0437\u043C\u0435\u0440"
  }),
  bn: mergeEn({
    appName: "\u0987\u09B8\u09B2\u09BE\u09AE\u09BF\u0995 \u09AD\u09BF\u09A1\u09BF\u0993 \u09AE\u09C7\u0995\u09BE\u09B0",
    quranStudio: "\u0995\u09C1\u09B0\u0986\u09A8 \u09B8\u09CD\u099F\u09C1\u09A1\u09BF\u0993",
    hadithStudio: "\u09B9\u09BE\u09A6\u09BF\u09B8 \u09B8\u09CD\u099F\u09C1\u09A1\u09BF\u0993",
    savedLibrary: "\u0986\u09AE\u09BE\u09B0 \u09AD\u09BF\u09A1\u09BF\u0993",
    exportMp4: "MP4 \u098F\u0995\u09CD\u09B8\u09AA\u09CB\u09B0\u09CD\u099F",
    exporting: "\u098F\u0995\u09CD\u09B8\u09AA\u09CB\u09B0\u09CD\u099F...",
    livePreview: "\u09B2\u09BE\u0987\u09AD \u09AA\u09CD\u09B0\u09BF\u09AD\u09BF\u0989",
    dimensions: "\u0986\u0995\u09BE\u09B0",
    duration: "\u09B8\u09AE\u09AF\u09BC",
    playPreview: "\u099A\u09BE\u09B2\u09BE\u09A8",
    pausePreview: "\u09AC\u09BF\u09B0\u09A4\u09BF",
    prevStep: "\u09AA\u09C2\u09B0\u09CD\u09AC\u09AC\u09B0\u09CD\u09A4\u09C0",
    nextStep: "\u09AA\u09B0\u09AC\u09B0\u09CD\u09A4\u09C0",
    startExport: "\u09B6\u09C1\u09B0\u09C1 \u0995\u09B0\u09C1\u09A8",
    stepOf: "\u09A7\u09BE\u09AA",
    step1Quran: "\u0986\u09AF\u09BC\u09BE\u09A4 \u0993 \u0995\u09BE\u09B0\u09C0",
    step2Bg: "\u09AA\u099F\u09AD\u09C2\u09AE\u09BF",
    step3Text: "\u09B2\u09C7\u0996\u09BE \u0993 \u09B0\u0999",
    step4Size: "\u0986\u0995\u09BE\u09B0 \u0993 MP4",
    step1Hadith: "\u09B9\u09BE\u09A6\u09BF\u09B8",
    step2Voice: "\u09AA\u09C1\u09B0\u09C1\u09B7 \u0995\u09A3\u09CD\u09A0",
    step3HadithStyle: "\u09B8\u09CD\u099F\u09BE\u0987\u09B2 \u0993 \u0986\u0995\u09BE\u09B0"
  }),
  fa: mergeEn({
    appName: "\u0633\u0627\u0632\u0646\u062F\u0647 \u0648\u06CC\u062F\u06CC\u0648 \u0627\u0633\u0644\u0627\u0645\u06CC",
    quranStudio: "\u0627\u0633\u062A\u0648\u062F\u06CC\u0648 \u0642\u0631\u0622\u0646",
    hadithStudio: "\u0627\u0633\u062A\u0648\u062F\u06CC\u0648 \u062D\u062F\u06CC\u062B",
    savedLibrary: "\u0648\u06CC\u062F\u06CC\u0648\u0647\u0627\u06CC \u0645\u0646",
    exportMp4: "\u062E\u0631\u0648\u062C\u06CC MP4",
    exporting: "\u062F\u0631 \u062D\u0627\u0644 \u062E\u0631\u0648\u062C\u06CC...",
    livePreview: "\u067E\u06CC\u0634\u0646\u0645\u0627\u06CC\u0634 \u0632\u0646\u062F\u0647",
    dimensions: "\u0627\u0628\u0639\u0627\u062F",
    duration: "\u0645\u062F\u062A",
    playPreview: "\u067E\u062E\u0634",
    pausePreview: "\u062A\u0648\u0642\u0641",
    prevStep: "\u0642\u0628\u0644\u06CC",
    nextStep: "\u0628\u0639\u062F\u06CC",
    startExport: "\u0634\u0631\u0648\u0639 \u062E\u0631\u0648\u062C\u06CC",
    stepOf: "\u0645\u0631\u062D\u0644\u0647",
    step1Quran: "\u0622\u06CC\u0627\u062A \u0648 \u0642\u0627\u0631\u06CC",
    step2Bg: "\u067E\u0633\u200C\u0632\u0645\u06CC\u0646\u0647",
    step3Text: "\u0645\u062A\u0646 \u0648 \u0631\u0646\u06AF",
    step4Size: "\u0627\u0646\u062F\u0627\u0632\u0647 \u0648 \u062E\u0631\u0648\u062C\u06CC",
    step1Hadith: "\u0627\u062D\u0627\u062F\u06CC\u062B",
    step2Voice: "\u0635\u062F\u0627\u06CC \u0645\u0631\u062F",
    step3HadithStyle: "\u0642\u0627\u0644\u0628 \u0648 \u0627\u0646\u062F\u0627\u0632\u0647"
  }),
  zh: mergeEn({
    appName: "\u4F0A\u65AF\u5170\u89C6\u9891\u5236\u4F5C",
    quranStudio: "\u53E4\u5170\u7ECF\u5DE5\u4F5C\u5BA4",
    hadithStudio: "\u5723\u8BAD\u5DE5\u4F5C\u5BA4",
    savedLibrary: "\u6211\u7684\u89C6\u9891",
    exportMp4: "\u5BFC\u51FA MP4",
    exporting: "\u5BFC\u51FA\u4E2D...",
    livePreview: "\u5B9E\u65F6\u9884\u89C8",
    dimensions: "\u5C3A\u5BF8",
    duration: "\u65F6\u957F",
    playPreview: "\u64AD\u653E\u9884\u89C8",
    pausePreview: "\u6682\u505C",
    prevStep: "\u4E0A\u4E00\u6B65",
    nextStep: "\u4E0B\u4E00\u6B65",
    startExport: "\u5F00\u59CB\u5BFC\u51FA",
    stepOf: "\u6B65\u9AA4",
    step1Quran: "\u7ECF\u6587\u4E0E\u8BF5\u8BFB\u8005",
    step2Bg: "\u80CC\u666F",
    step3Text: "\u6587\u5B57\u4E0E\u989C\u8272",
    step4Size: "\u5C3A\u5BF8\u4E0E\u5BFC\u51FA",
    step1Hadith: "\u5723\u8BAD\u5E93",
    step2Voice: "\u7537\u58F0\u6717\u8BFB",
    step3HadithStyle: "\u6837\u5F0F\u4E0E\u5C3A\u5BF8"
  }),
  ms: mergeEn({
    appName: "Pembuat Video Islamik",
    quranStudio: "Studio Al-Quran",
    hadithStudio: "Studio Hadis",
    savedLibrary: "Video Saya",
    exportMp4: "Eksport MP4",
    exporting: "Mengeksport...",
    livePreview: "Pratonton Langsung",
    dimensions: "Saiz",
    duration: "Tempoh",
    playPreview: "Main",
    pausePreview: "Jeda",
    prevStep: "Sebelum",
    nextStep: "Seterusnya",
    startExport: "Eksport",
    stepOf: "Langkah",
    step1Quran: "Ayat & Qari",
    step2Bg: "Latar",
    step3Text: "Teks & Warna",
    step4Size: "Saiz & MP4",
    step1Hadith: "Hadis",
    step2Voice: "Suara Lelaki",
    step3HadithStyle: "Gaya & Saiz"
  }),
  hi: mergeEn({
    appName: "\u0907\u0938\u094D\u0932\u093E\u092E\u0940 \u0935\u0940\u0921\u093F\u092F\u094B \u092E\u0947\u0915\u0930",
    quranStudio: "\u0915\u093C\u0941\u0930\u0906\u0928 \u0938\u094D\u091F\u0942\u0921\u093F\u092F\u094B",
    hadithStudio: "\u0939\u0926\u0940\u0938 \u0938\u094D\u091F\u0942\u0921\u093F\u092F\u094B",
    savedLibrary: "\u092E\u0947\u0930\u0947 \u0935\u0940\u0921\u093F\u092F\u094B",
    exportMp4: "MP4 \u0928\u093F\u0930\u094D\u092F\u093E\u0924",
    exporting: "\u0928\u093F\u0930\u094D\u092F\u093E\u0924...",
    livePreview: "\u0932\u093E\u0907\u0935 \u092A\u0942\u0930\u094D\u0935\u093E\u0935\u0932\u094B\u0915\u0928",
    dimensions: "\u0906\u0915\u093E\u0930",
    duration: "\u0905\u0935\u0927\u093F",
    playPreview: "\u091A\u0932\u093E\u090F\u0902",
    pausePreview: "\u0930\u094B\u0915\u0947\u0902",
    prevStep: "\u092A\u093F\u091B\u0932\u093E",
    nextStep: "\u0905\u0917\u0932\u093E",
    startExport: "\u0936\u0941\u0930\u0942 \u0915\u0930\u0947\u0902",
    stepOf: "\u091A\u0930\u0923",
    step1Quran: "\u0906\u092F\u0924 \u0935 \u0915\u093C\u093E\u0930\u0940",
    step2Bg: "\u092C\u0948\u0915\u0917\u094D\u0930\u093E\u0909\u0902\u0921",
    step3Text: "\u091F\u0947\u0915\u094D\u0938\u094D\u091F \u0935 \u0930\u0902\u0917",
    step4Size: "\u0906\u0915\u093E\u0930 \u0935 MP4",
    step1Hadith: "\u0939\u0926\u0940\u0938",
    step2Voice: "\u092A\u0941\u0930\u0941\u0937 \u0906\u0935\u093E\u091C\u093C",
    step3HadithStyle: "\u0936\u0948\u0932\u0940 \u0935 \u0906\u0915\u093E\u0930"
  }),
  pt: mergeEn({
    appName: "Criador de V\xEDdeos Isl\xE2micos",
    quranStudio: "Est\xFAdio Alcor\xE3o",
    hadithStudio: "Est\xFAdio Hadith",
    savedLibrary: "Meus V\xEDdeos",
    exportMp4: "Exportar MP4",
    exporting: "Exportando...",
    livePreview: "Pr\xE9via ao Vivo",
    dimensions: "Tamanho",
    duration: "Dura\xE7\xE3o",
    playPreview: "Reproduzir",
    pausePreview: "Pausar",
    prevStep: "Anterior",
    nextStep: "Pr\xF3ximo",
    startExport: "Exportar",
    stepOf: "Passo",
    step1Quran: "Versos e Recitador",
    step2Bg: "Fundos",
    step3Text: "Texto e Cor",
    step4Size: "Tamanho e MP4",
    step1Hadith: "Hadiths",
    step2Voice: "Voz Masculina",
    step3HadithStyle: "Estilo e Tamanho"
  }),
  it: mergeEn({
    appName: "Creatore di Video Islamici",
    quranStudio: "Studio Corano",
    hadithStudio: "Studio Hadith",
    savedLibrary: "I Miei Video",
    exportMp4: "Esporta MP4",
    exporting: "Esporto...",
    livePreview: "Anteprima Live",
    dimensions: "Formato",
    duration: "Durata",
    playPreview: "Riproduci",
    pausePreview: "Pausa",
    prevStep: "Indietro",
    nextStep: "Avanti",
    startExport: "Esporta",
    stepOf: "Passo",
    step1Quran: "Versetti e Recitatore",
    step2Bg: "Sfondi",
    step3Text: "Testo e Colore",
    step4Size: "Formato e MP4",
    step1Hadith: "Hadith",
    step2Voice: "Voce Maschile",
    step3HadithStyle: "Stile e Formato"
  })
};

// src/server/quranExporter.ts
var FONT_FILES = [
  ["AmiriQuran-Regular.ttf", "Amiri Quran"],
  ["Amiri-Regular.ttf", "Amiri"],
  ["Amiri-Bold.ttf", "Amiri"],
  ["ScheherazadeNew-Regular.ttf", "Scheherazade New"],
  ["ScheherazadeNew-Bold.ttf", "Scheherazade New"],
  ["ReemKufi-Regular.ttf", "Reem Kufi"],
  ["ArefRuqaa-Regular.ttf", "Aref Ruqaa"],
  ["ArefRuqaa-Bold.ttf", "Aref Ruqaa"],
  ["Cairo-400.ttf", "Cairo"],
  ["Cairo-500.ttf", "Cairo"],
  ["Cairo-600.ttf", "Cairo"],
  ["Cairo-700.ttf", "Cairo"],
  ["Tajawal-400.ttf", "Tajawal"],
  ["Tajawal-500.ttf", "Tajawal"],
  ["Tajawal-700.ttf", "Tajawal"]
];
var ALLOWED_BG_HOSTS = /* @__PURE__ */ new Set([
  "cdn.pixabay.com",
  "pixabay.com",
  "vod-progressive.akamaized.net",
  "i.vimeocdn.com"
]);
var ALLOWED_FONTS = /* @__PURE__ */ new Set([
  "Amiri Quran",
  "Amiri",
  "Scheherazade New",
  "Reem Kufi",
  "Aref Ruqaa",
  "Cairo",
  "Tajawal"
]);
var ALLOWED_RATIOS = /* @__PURE__ */ new Set(["9:16", "16:9", "1:1", "4:5", "4:3", "3:4", "21:9", "2:3"]);
var ALLOWED_LAYOUTS = ["separate", "grouped", "single"];
var ALLOWED_LOOP_MODES = ["auto-rotate", "full-continuous", "auto-extend", "single-hold"];
var ALLOWED_QUEUE_MODES = ["single", "custom", "multi", "full-mushaf"];
var ALLOWED_REPEAT_MODES = ["count", "duration"];
var VFR_TAIL_EPS_SEC = 0.15;
var JPEG_QUALITY = 74;
var JOB_TTL_MS = 4 * 60 * 60 * 1e3;
var MAX_BLOCK_CONCURRENCY = 3;
var VIDEO_CRF = "32";
var VIDEO_PRESET = "veryfast";
var AUDIO_BITRATE = "80k";
var ExportRequestError = class extends Error {
  constructor(code, message) {
    super(message);
    this.code = code;
  }
};
var bundledFfmpegPath = typeof ffmpegStaticPath === "string" && ffmpegStaticPath ? ffmpegStaticPath : null;
function ffmpegBin(opts) {
  return opts?.ffmpegPath || process.env.FFMPEG_PATH || bundledFfmpegPath || "ffmpeg";
}
var capabilityPromise = null;
var canvasModulePromise = null;
function getCanvasModule() {
  if (!canvasModulePromise) {
    canvasModulePromise = import("@napi-rs/canvas").then((mod) => mod ?? null).catch(() => null);
  }
  return canvasModulePromise;
}
function probeFfmpeg(bin) {
  return new Promise((resolve) => {
    let done = false;
    const finish = (value) => {
      if (done) return;
      done = true;
      resolve(value);
    };
    try {
      const child = spawn(bin, ["-version"], { stdio: ["ignore", "pipe", "ignore"] });
      let out = "";
      const timer = setTimeout(() => {
        try {
          child.kill("SIGKILL");
        } catch {
        }
        finish(null);
      }, 5e3);
      child.stdout.on("data", (d) => {
        out += String(d);
        if (out.length > 400) out = out.slice(0, 400);
      });
      child.on("error", () => {
        clearTimeout(timer);
        finish(null);
      });
      child.on("close", (code) => {
        clearTimeout(timer);
        if (code === 0) {
          const firstLine = out.split("\n")[0]?.trim() || "ffmpeg";
          finish(firstLine.replace(/^ffmpeg version\s+/i, "").slice(0, 80));
        } else {
          finish(null);
        }
      });
    } catch {
      finish(null);
    }
  });
}
var IS_SERVERLESS = Boolean(process.env.VERCEL) || Boolean(process.env.VERCEL_ENV) || Boolean(process.env.AWS_LAMBDA_FUNCTION_NAME) || Boolean(process.env.NETLIFY);
function getQuranExportCapabilities() {
  if (!capabilityPromise) {
    capabilityPromise = (async () => {
      if (IS_SERVERLESS) {
        const remoteReady = Boolean((process.env.GH_TOKEN || process.env.GITHUB_TOKEN || "").trim()) && Boolean((process.env.GH_REPO || process.env.GITHUB_REPOSITORY || "").trim());
        return {
          native: false,
          canvas: false,
          maxSingleDurationMs: MAX_SUPPORTED_DURATION_MS,
          remote: remoteReady,
          reason: remoteReady ? "serverless-github-actions" : "serverless"
        };
      }
      const [ffmpegVersion, canvasMod] = await Promise.all([
        probeFfmpeg(ffmpegBin()),
        getCanvasModule()
      ]);
      const canvasOk = Boolean(canvasMod && typeof canvasMod.createCanvas === "function");
      const native = Boolean(ffmpegVersion && canvasOk);
      return {
        native,
        ffmpeg: ffmpegVersion || void 0,
        canvas: canvasOk,
        maxSingleDurationMs: MAX_SUPPORTED_DURATION_MS,
        reason: native ? void 0 : !ffmpegVersion ? "ffmpeg-missing" : "canvas-missing"
      };
    })();
  }
  return capabilityPromise;
}
var fontsRegisteredRoot = null;
function ensureFonts(canvasMod, projectRoot) {
  if (fontsRegisteredRoot) return;
  const fontDir = path2.join(projectRoot, "public", "fonts");
  for (const [file, family] of FONT_FILES) {
    const full = path2.join(fontDir, file);
    if (fs.existsSync(full)) {
      try {
        canvasMod.GlobalFonts.registerFromPath(full, family);
      } catch {
      }
    }
  }
  fontsRegisteredRoot = projectRoot;
}
var BackgroundImageStore = class {
  constructor(canvasMod, projectRoot) {
    this.cache = /* @__PURE__ */ new Map();
    this.maxEntries = 16;
    this.canvasMod = canvasMod;
    this.projectRoot = projectRoot;
  }
  resolveLocalFile(rawPath) {
    if (!rawPath.startsWith("/")) return null;
    let clean = rawPath.split("?")[0].split("#")[0];
    try {
      clean = decodeURIComponent(clean);
    } catch {
    }
    if (clean.includes("\0")) return null;
    const root = path2.resolve(this.projectRoot);
    const candidates = [
      path2.join(root, clean),
      path2.join(root, "public", clean),
      path2.join(root, "dist", clean)
    ];
    for (const candidate of candidates) {
      const resolved = path2.resolve(candidate);
      if (!resolved.startsWith(root + path2.sep) && resolved !== root) continue;
      if (fs.existsSync(resolved) && fs.statSync(resolved).isFile()) return resolved;
    }
    return null;
  }
  resolveRemoteUrl(asset) {
    const sources = [asset.previewUrl, asset.url].filter(Boolean);
    for (const src of sources) {
      if (!src) continue;
      let candidate = src;
      if (src.startsWith("/api/proxy/media")) {
        try {
          const parsed = new URL(src, "http://localhost");
          candidate = parsed.searchParams.get("url") || "";
        } catch {
          candidate = "";
        }
      }
      if (!candidate.startsWith("https://")) continue;
      try {
        const parsed = new URL(candidate);
        if (!ALLOWED_BG_HOSTS.has(parsed.hostname.toLowerCase())) continue;
        return parsed.toString();
      } catch {
      }
    }
    return null;
  }
  async fetchRemote(url) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 15e3);
    try {
      const res = await fetch(url, { signal: controller.signal });
      if (!res.ok) return null;
      const contentType = (res.headers.get("content-type") || "").toLowerCase();
      if (contentType.includes("json") || contentType.includes("html")) return null;
      const arr = new Uint8Array(await res.arrayBuffer());
      if (arr.byteLength < 500 || arr.byteLength > 15 * 1024 * 1024) return null;
      return await this.canvasMod.loadImage(Buffer.from(arr));
    } catch {
      return null;
    } finally {
      clearTimeout(timer);
    }
  }
  async get(asset) {
    if (!asset) return null;
    const key = `${asset.id}|${asset.previewUrl}|${asset.url}`;
    if (this.cache.has(key)) {
      const existing = this.cache.get(key) ?? null;
      this.cache.delete(key);
      this.cache.set(key, existing);
      return existing;
    }
    let image = null;
    try {
      const local = this.resolveLocalFile(asset.previewUrl || "");
      if (local) {
        image = await this.canvasMod.loadImage(local);
      } else {
        const remote = this.resolveRemoteUrl(asset);
        if (remote) image = await this.fetchRemote(remote);
      }
    } catch {
      image = null;
    }
    this.cache.set(key, image);
    while (this.cache.size > this.maxEntries) {
      const oldest = this.cache.keys().next().value;
      if (oldest === void 0) break;
      this.cache.delete(oldest);
    }
    return image;
  }
};
function safeString(value, maxLength) {
  return typeof value === "string" ? value.slice(0, maxLength) : "";
}
function safeBool(value, fallback) {
  return typeof value === "boolean" ? value : fallback;
}
function safeHex(value, fallback) {
  return typeof value === "string" && /^#[0-9a-fA-F]{6}$/.test(value) ? value : fallback;
}
function sanitizeStyle(raw) {
  const src = raw && typeof raw === "object" ? raw : {};
  const fontFamily = typeof src.fontFamily === "string" && ALLOWED_FONTS.has(src.fontFamily) ? src.fontFamily : "Amiri Quran";
  const ratio = typeof src.aspectRatio === "string" && ALLOWED_RATIOS.has(src.aspectRatio) ? src.aspectRatio : "16:9";
  const position = ["top", "center", "bottom"].includes(String(src.position)) ? src.position : "center";
  const fontNum = Number(src.fontSize);
  return {
    fontFamily,
    fontSize: Number.isFinite(fontNum) ? Math.max(26, Math.min(72, Math.round(fontNum))) : 44,
    textColor: safeHex(src.textColor, "#FFFFFF"),
    metaTextColor: safeHex(src.metaTextColor, "#E7C873"),
    translationColor: safeHex(src.translationColor, "#F4F1EA"),
    shadowEnabled: safeBool(src.shadowEnabled, true),
    strokeEnabled: safeBool(src.strokeEnabled, false),
    position,
    overlayDarkness: Number.isFinite(Number(src.overlayDarkness)) ? Math.max(0, Math.min(80, Math.round(Number(src.overlayDarkness)))) : 28,
    showCornerMeta: safeBool(src.showCornerMeta, true),
    showReciterName: safeBool(src.showReciterName, true),
    showTranslation: safeBool(src.showTranslation, false),
    translationLang: sanitizeTranslationLang(src.translationLang),
    aspectRatio: ratio
  };
}
function sanitizeBackgrounds(raw) {
  if (!Array.isArray(raw)) return [];
  const out = [];
  for (const item of raw.slice(0, 200)) {
    if (!item || typeof item !== "object") continue;
    const src = item;
    const id = safeString(src.id, 120);
    const previewUrl = safeString(src.previewUrl, 1500);
    if (!id || !previewUrl) continue;
    const type = src.type === "image" ? "image" : "video";
    const duration = Number(src.durationSec);
    out.push({
      id,
      type,
      category: "nature",
      title: safeString(src.title, 160) || id,
      url: safeString(src.url, 1500),
      previewUrl,
      durationSec: Number.isFinite(duration) ? Math.max(5, Math.min(600, duration)) : 30,
      source: src.source === "studio" || src.source === "procedural" ? src.source : "pixabay"
    });
  }
  return out;
}
function sanitizeRequest(raw) {
  const body = raw && typeof raw === "object" ? raw : {};
  const layout = ALLOWED_LAYOUTS.includes(body.layout) ? body.layout : "separate";
  const quality = body.quality === "720p" ? "720p" : "1080p";
  const style = sanitizeStyle(body.style);
  const reciter = resolveReciter(safeString(body.reciterId, 60));
  const selectionRaw = body.selection && typeof body.selection === "object" ? body.selection : {};
  const selection = normalizeQuranSelection(selectionRaw);
  const mode = ALLOWED_QUEUE_MODES.includes(selectionRaw.mode) ? selectionRaw.mode : "single";
  selection.mode = mode;
  const repeatMode = ALLOWED_REPEAT_MODES.includes(selectionRaw.repeatMode) ? selectionRaw.repeatMode : "count";
  const repeatCount = Math.max(1, Math.min(200, Math.floor(Number(selectionRaw.repeatCount) || 1)));
  const targetMinutes = Math.max(0, Math.min(1440, Math.round(Number(selectionRaw.targetMinutes) || 0)));
  const bgLoopMode = ALLOWED_LOOP_MODES.includes(body.bgLoopMode) ? body.bgLoopMode : "auto-rotate";
  const reciterName = safeString(body.reciterName, 120) || reciter.name;
  const backgrounds = sanitizeBackgrounds(body.backgrounds);
  const request = {
    quality,
    layout,
    style,
    reciterId: reciter.id,
    reciterName,
    selection: {
      mode,
      surahStart: selection.surahStart,
      surahEnd: selection.surahEnd,
      fromAyah: selection.fromAyah,
      toAyah: selection.toAyah,
      queue: selection.queue,
      repeatMode,
      repeatCount,
      targetMinutes
    },
    backgrounds,
    bgLoopMode
  };
  return { request, selection, repeatMode, repeatCount, targetMinutes };
}
function buildQuranExportRequest(raw) {
  return sanitizeRequest(raw).request;
}
function buildSegmentsForPart(part, verses, baseMs, totalMs) {
  const start = Math.max(0, part.startMs);
  const end = Math.min(totalMs, part.endMs);
  const segs = [];
  if (end <= start) return segs;
  const pushClip = (v, cycleOffset) => {
    const vs = cycleOffset + v.startMs;
    const ve = cycleOffset + v.endMs;
    const s = Math.max(vs, start);
    const e = Math.min(ve, end);
    const dur = Math.round(e - s);
    if (dur < 20) return;
    if (typeof v.surahStartMs !== "number" || !Number.isFinite(v.surahStartMs)) {
      throw new ExportRequestError("NO_TIMING", "\u062A\u0639\u0630\u0631 \u0642\u0631\u0627\u0621\u0629 \u062A\u0648\u0642\u064A\u062A \u0627\u0644\u0622\u064A\u0627\u062A \u0627\u0644\u0631\u0633\u0645\u064A.");
    }
    segs.push({
      verse: v,
      timeMs: s,
      durMs: dur,
      audioSurah: v.surahNumber,
      audioStartMs: Math.round(v.surahStartMs + (s - vs))
    });
  };
  const repeated = end > baseMs + 1;
  if (!repeated) {
    for (const v of verses) {
      if (v.endMs <= start) continue;
      if (v.startMs >= end) break;
      pushClip(v, 0);
    }
  } else {
    const firstCycle = Math.floor(start / baseMs);
    const lastCycle = Math.floor((end - 1) / baseMs);
    for (let c = firstCycle; c <= lastCycle; c++) {
      const offset = c * baseMs;
      for (const v of verses) {
        if (offset + v.endMs <= start) continue;
        if (offset + v.startMs >= end) break;
        pushClip(v, offset);
      }
    }
  }
  return segs;
}
function buildBlocks(parts, verses, baseMs, totalMs) {
  const blocks = [];
  const partBlockIds = parts.map(() => []);
  for (let pi = 0; pi < parts.length; pi++) {
    const segs = buildSegmentsForPart(parts[pi], verses, baseMs, totalMs);
    let current = null;
    for (const seg of segs) {
      const contiguous = current && current.surahNumber === seg.audioSurah && Math.abs(seg.audioStartMs - (current.audioStartMs + current.audioDurMs)) <= 5;
      if (contiguous && current) {
        current.segs.push(seg);
        current.audioDurMs += seg.durMs;
      } else {
        current = {
          id: blocks.length,
          surahNumber: seg.audioSurah,
          surahName: seg.verse.surahName,
          audioStartMs: seg.audioStartMs,
          audioDurMs: seg.durMs,
          segs: [seg],
          partIndex: pi
        };
        blocks.push(current);
        partBlockIds[pi].push(current.id);
      }
    }
  }
  return { blocks, partBlockIds };
}
function runFfmpeg(bin, args, abort) {
  return new Promise((resolve, reject) => {
    if (abort.aborted) {
      reject(new Error("ABORTED"));
      return;
    }
    const child = spawn(bin, args, { stdio: ["ignore", "ignore", "pipe"] });
    abort.children.add(child);
    let stderr = "";
    child.stderr.on("data", (chunk) => {
      stderr = (stderr + String(chunk)).slice(-4e3);
    });
    child.on("error", (err) => {
      abort.children.delete(child);
      reject(new Error(`FFMPEG_SPAWN: ${err.message}`));
    });
    child.on("close", (code) => {
      abort.children.delete(child);
      if (abort.aborted) {
        reject(new Error("ABORTED"));
      } else if (code === 0) {
        resolve();
      } else {
        console.error(`[ffmpeg] exit ${code}
${stderr.slice(-1500)}`);
        reject(new Error(`FFMPEG_EXIT_${code}: ${stderr.slice(-600)}`));
      }
    });
  });
}
async function downloadSurahAudio(reciterId, baseUrl, surahNumber, cacheRoot) {
  const dir = path2.join(cacheRoot, "audio", reciterId);
  await fsp2.mkdir(dir, { recursive: true });
  const filePath = path2.join(dir, `${String(surahNumber).padStart(3, "0")}.mp3`);
  try {
    const stat = await fsp2.stat(filePath);
    if (stat.size > 6e4) return filePath;
  } catch {
  }
  const url = buildMp3QuranSurahUrl(baseUrl, surahNumber);
  let lastErr = null;
  for (let attempt = 0; attempt < 2; attempt++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 12e4);
    try {
      const res = await fetch(url, { signal: controller.signal });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const contentType = (res.headers.get("content-type") || "").toLowerCase();
      if (contentType.includes("json") || contentType.includes("html")) throw new Error("Invalid content");
      const bytes = new Uint8Array(await res.arrayBuffer());
      if (bytes.byteLength < 6e4) throw new Error("Audio too small");
      const tmp = `${filePath}.${crypto.randomBytes(4).toString("hex")}.part`;
      await fsp2.writeFile(tmp, bytes);
      await fsp2.rename(tmp, filePath);
      return filePath;
    } catch (err) {
      lastErr = err;
    } finally {
      clearTimeout(timer);
    }
  }
  throw new ExportRequestError(
    "AUDIO_DOWNLOAD",
    `\u062A\u0639\u0630\u0631 \u062A\u0646\u0632\u064A\u0644 \u062A\u0644\u0627\u0648\u0629 \u0633\u0648\u0631\u0629 \u0631\u0642\u0645 ${surahNumber}: ${lastErr instanceof Error ? lastErr.message : "\u062E\u0637\u0623"}`
  );
}
async function mapLimit(items, limit, fn) {
  let next = 0;
  const worker = async () => {
    while (next < items.length) {
      const i = next;
      next += 1;
      await fn(items[i], i);
    }
  };
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, () => worker()));
}
var tick = () => new Promise((resolve) => setImmediate(resolve));
var jobs = /* @__PURE__ */ new Map();
var ACTIVE_STATES = /* @__PURE__ */ new Set(["preparing", "rendering", "muxing"]);
function cloneStatus(status) {
  return {
    ...status,
    completedFiles: status.completedFiles.map((f) => ({ ...f }))
  };
}
function isActive(rec) {
  return ACTIVE_STATES.has(rec.status.status);
}
async function safeRm(target) {
  try {
    await fsp2.rm(target, { recursive: true, force: true });
  } catch {
  }
}
function scheduleJobCleanup(rec, delayMs, removeRecord) {
  const timer = setTimeout(() => {
    void safeRm(rec.dir).finally(() => {
      if (removeRecord) jobs.delete(rec.id);
    });
  }, delayMs);
  timer.unref?.();
  rec.timers.push(timer);
}
async function pruneOldJobs() {
  const now = Date.now();
  for (const rec of Array.from(jobs.values())) {
    if (!isActive(rec) && now - rec.createdAt > JOB_TTL_MS) {
      rec.timers.forEach((t) => clearTimeout(t));
      jobs.delete(rec.id);
      await safeRm(rec.dir);
    }
  }
}
function getQuranExportJob(id) {
  const rec = jobs.get(id);
  return rec ? cloneStatus(rec.status) : null;
}
function getQuranExportFile(id, index) {
  const rec = jobs.get(id);
  if (!rec || !Number.isInteger(index) || index < 0 || index >= rec.files.length) return null;
  return rec.files[index];
}
function cancelQuranExportJob(id) {
  const rec = jobs.get(id);
  if (!rec) return false;
  if (!isActive(rec)) return true;
  rec.abort.aborted = true;
  for (const child of rec.abort.children) {
    try {
      child.kill("SIGKILL");
    } catch {
    }
  }
  rec.status = {
    ...rec.status,
    status: "cancelled",
    percent: 0,
    message: "\u062A\u0645 \u0625\u0644\u063A\u0627\u0621 \u0639\u0645\u0644\u064A\u0629 \u0627\u0644\u062A\u0635\u062F\u064A\u0631",
    etaSeconds: null,
    finishedAt: Date.now()
  };
  rec.files = [];
  scheduleJobCleanup(rec, 2 * 60 * 1e3, true);
  return true;
}
async function startQuranExportJob(rawBody, options) {
  const caps = await getQuranExportCapabilities();
  if (!caps.native) {
    throw new ExportRequestError("NATIVE_UNAVAILABLE", "\u0645\u062D\u0631\u0643 \u0627\u0644\u062A\u0635\u062F\u064A\u0631 \u0627\u0644\u0633\u0631\u064A\u0639 \u063A\u064A\u0631 \u0645\u062A\u0627\u062D \u0639\u0644\u0649 \u0647\u0630\u0627 \u0627\u0644\u062E\u0627\u062F\u0645.");
  }
  const parsed = sanitizeRequest(rawBody);
  const id = crypto.randomBytes(9).toString("hex");
  const dir = path2.join(options.workRoot, id);
  await fsp2.mkdir(dir, { recursive: true });
  await pruneOldJobs();
  for (const other of Array.from(jobs.values())) {
    if (isActive(other) && other.id !== id) cancelQuranExportJob(other.id);
  }
  const startedAt = Date.now();
  const record = {
    id,
    dir,
    abort: { aborted: false, children: /* @__PURE__ */ new Set() },
    files: [],
    createdAt: startedAt,
    timers: [],
    status: {
      id,
      status: "preparing",
      percent: 1,
      message: "\u062C\u0627\u0631\u064A \u062A\u062C\u0647\u064A\u0632 \u062E\u0637\u0629 \u0627\u0644\u062A\u0635\u062F\u064A\u0631...",
      etaSeconds: null,
      totalParts: 0,
      currentPart: 1,
      totalFiles: 0,
      completedFiles: [],
      startedAt
    }
  };
  jobs.set(id, record);
  void runJob(record, parsed, options).catch(async (err) => {
    if (record.abort.aborted || err instanceof Error && err.message === "ABORTED") {
      record.status = {
        ...record.status,
        status: "cancelled",
        percent: 0,
        message: "\u062A\u0645 \u0625\u0644\u063A\u0627\u0621 \u0639\u0645\u0644\u064A\u0629 \u0627\u0644\u062A\u0635\u062F\u064A\u0631",
        etaSeconds: null,
        finishedAt: Date.now()
      };
      await safeRm(record.dir);
      scheduleJobCleanup(record, 2 * 60 * 1e3, false);
      return;
    }
    const message = messageForError(err);
    record.status = {
      ...record.status,
      status: "error",
      percent: 0,
      message,
      error: message,
      etaSeconds: null,
      finishedAt: Date.now()
    };
    await safeRm(record.dir);
    scheduleJobCleanup(record, 10 * 60 * 1e3, true);
  });
  return cloneStatus(record.status);
}
function messageForError(err) {
  if (err instanceof ExportRequestError) return err.message;
  if (err instanceof Error) {
    if (err.message.startsWith("FFMPEG")) {
      return "\u062A\u0639\u0630\u0631 \u062A\u0631\u0645\u064A\u0632 \u0623\u062D\u062F \u0645\u0642\u0627\u0637\u0639 \u0627\u0644\u0641\u064A\u062F\u064A\u0648. \u0623\u0639\u062F \u0627\u0644\u0645\u062D\u0627\u0648\u0644\u0629.";
    }
    if (err.message === "MAX_DURATION") {
      return "\u0627\u0644\u0645\u062F\u0629 \u0627\u0644\u0645\u0637\u0644\u0648\u0628\u0629 \u062A\u062A\u062C\u0627\u0648\u0632 \u0627\u0644\u062D\u062F \u0627\u0644\u0623\u0642\u0635\u0649 \u0627\u0644\u0645\u0633\u0645\u0648\u062D \u0644\u0644\u062A\u0635\u062F\u064A\u0631 (48 \u0633\u0627\u0639\u0629).";
    }
    if (err.message === "NO_TIMING") {
      return "\u062A\u0639\u0630\u0631 \u062C\u0644\u0628 \u062A\u0648\u0642\u064A\u062A \u0627\u0644\u0622\u064A\u0627\u062A \u0627\u0644\u0631\u0633\u0645\u064A. \u062A\u062D\u0642\u0642 \u0645\u0646 \u0627\u0644\u0627\u062A\u0635\u0627\u0644 \u062B\u0645 \u0623\u0639\u062F \u0627\u0644\u0645\u062D\u0627\u0648\u0644\u0629.";
    }
    if (err.message === "EMPTY_TIMELINE") {
      return "\u0644\u0627 \u062A\u0648\u062C\u062F \u0622\u064A\u0627\u062A \u062C\u0627\u0647\u0632\u0629 \u0644\u0644\u062A\u0635\u062F\u064A\u0631. \u0627\u062E\u062A\u0631 \u0645\u062D\u062A\u0648\u0649 \u0623\u0648\u0644\u0627\u064B.";
    }
  }
  return "\u062A\u0639\u0630\u0631 \u0625\u0643\u0645\u0627\u0644 \u0639\u0645\u0644\u064A\u0629 \u0627\u0644\u062A\u0635\u062F\u064A\u0631. \u0623\u0639\u062F \u0627\u0644\u0645\u062D\u0627\u0648\u0644\u0629.";
}
async function runJob(record, parsed, options) {
  const { request, selection, repeatMode, repeatCount, targetMinutes } = parsed;
  const abort = record.abort;
  const startedAt = record.status.startedAt;
  const canvasMod = await getCanvasModule();
  if (!canvasMod) throw new ExportRequestError("NATIVE_UNAVAILABLE", "\u0645\u062D\u0631\u0643 \u0627\u0644\u0631\u0633\u0645 \u063A\u064A\u0631 \u0645\u062A\u0627\u062D.");
  ensureFonts(canvasMod, options.projectRoot);
  const ffmpeg = ffmpegBin(options);
  const setProgress = (patch, percent) => {
    const nextPercent = percent !== void 0 ? percent : record.status.percent;
    const clamped = Math.max(0, Math.min(100, Math.round(nextPercent)));
    record.status = {
      ...record.status,
      ...patch,
      percent: clamped,
      etaSeconds: calculateEtaSeconds(clamped, Date.now() - startedAt)
    };
  };
  if (abort.aborted) throw new Error("ABORTED");
  setProgress({ status: "preparing", percent: 2, message: "\u062C\u0627\u0631\u064A \u062A\u062D\u0645\u064A\u0644 \u0627\u0644\u0622\u064A\u0627\u062A \u0648\u062A\u0648\u0642\u064A\u062A\u0647\u0627 \u0627\u0644\u0631\u0633\u0645\u064A..." });
  const reciter = resolveReciter(request.reciterId);
  const loaded = await loadQuranSelectionVerses(selection, reciter.id, request.style.translationLang);
  const verses = loaded.verses;
  if (verses.length === 0) throw new Error("EMPTY_TIMELINE");
  if (!loaded.exactTiming) throw new Error("NO_TIMING");
  const baseMs = Math.max(1, verses[verses.length - 1].endMs);
  const rawTotal = repeatMode === "count" ? baseMs * Math.max(1, repeatCount) : targetMinutes > 0 ? Math.max(baseMs, Math.round(targetMinutes * 60 * 1e3)) : baseMs;
  if (rawTotal > MAX_SUPPORTED_DURATION_MS + 1e3) throw new Error("MAX_DURATION");
  const totalMs = Math.max(1e3, Math.min(Math.round(rawTotal), MAX_SUPPORTED_DURATION_MS));
  const parts = planExportParts({
    mode: "quran",
    verses,
    hadithSlides: [],
    totalDurationMs: totalMs
  });
  const groups = planExportGroups(parts, request.layout);
  const totalFiles = Math.max(1, groups.length);
  const partToFileIndex = /* @__PURE__ */ new Map();
  groups.forEach((g, gi) => g.parts.forEach((p) => partToFileIndex.set(p.index, gi)));
  const { blocks, partBlockIds } = buildBlocks(parts, verses, baseMs, totalMs);
  if (blocks.length === 0) throw new Error("EMPTY_TIMELINE");
  const framesTotal = blocks.reduce((acc, b) => acc + b.segs.length, 0);
  setProgress(
    {
      totalParts: totalFiles,
      totalFiles,
      framesDone: 0,
      framesTotal,
      blocksDone: 0,
      blocksTotal: blocks.length,
      currentPart: 1,
      currentPartLabel: groups[0]?.label
    },
    3
  );
  const uniqueSurahs = Array.from(new Set(blocks.map((b) => b.surahNumber)));
  const audioPaths = /* @__PURE__ */ new Map();
  let downloaded = 0;
  await mapLimit(uniqueSurahs, 4, async (surahNumber) => {
    if (abort.aborted) throw new Error("ABORTED");
    const filePath = await downloadSurahAudio(
      reciter.id,
      reciter.mp3QuranBaseUrl,
      surahNumber,
      options.workRoot
    );
    audioPaths.set(surahNumber, filePath);
    downloaded += 1;
    setProgress(
      {
        message: `\u062C\u0627\u0631\u064A \u062A\u062C\u0647\u064A\u0632 \u0627\u0644\u062A\u0644\u0627\u0648\u0629 (${downloaded}/${uniqueSurahs.length})...`
      },
      3 + 3 * (downloaded / Math.max(1, uniqueSurahs.length))
    );
  });
  const { width, height } = getResolutionDimensions(request.style.aspectRatio, request.quality);
  const canvas = canvasMod.createCanvas(width, height);
  const ctx = canvas.getContext("2d");
  const framesDir = path2.join(record.dir, "frames");
  const blocksDir = path2.join(record.dir, "blocks");
  await fsp2.mkdir(framesDir, { recursive: true });
  await fsp2.mkdir(blocksDir, { recursive: true });
  const backgroundStore = new BackgroundImageStore(canvasMod, options.projectRoot);
  const translationDir = getTranslationDir(request.style.translationLang);
  const encodeConcurrency = Math.max(1, Math.min(MAX_BLOCK_CONCURRENCY, os2.cpus().length - 1 || 1));
  const runningEncodes = /* @__PURE__ */ new Set();
  const blockPaths = /* @__PURE__ */ new Map();
  let framesDone = 0;
  let blocksDone = 0;
  let encodeError = null;
  const blockPath = (blockId) => path2.join(blocksDir, `b${blockId}.mp4`);
  const launchEncode = (block, listPath, framePaths) => {
    const outPath = blockPath(block.id);
    const durSec = block.audioDurMs / 1e3;
    const args = [
      "-y",
      "-hide_banner",
      "-loglevel",
      "error",
      "-f",
      "concat",
      "-safe",
      "0",
      "-i",
      listPath,
      "-ss",
      (block.audioStartMs / 1e3).toFixed(3),
      "-t",
      durSec.toFixed(3),
      "-i",
      audioPaths.get(block.surahNumber),
      "-fps_mode",
      "vfr",
      "-c:v",
      "libx264",
      "-preset",
      VIDEO_PRESET,
      "-tune",
      "stillimage",
      "-crf",
      VIDEO_CRF,
      "-pix_fmt",
      "yuv420p",
      "-g",
      "48",
      "-c:a",
      "aac",
      "-aac_coder",
      "fast",
      "-ac",
      "1",
      "-b:a",
      AUDIO_BITRATE,
      "-t",
      durSec.toFixed(3),
      "-movflags",
      "+faststart",
      outPath
    ];
    const task = runFfmpeg(ffmpeg, args, abort).then(async () => {
      blockPaths.set(block.id, outPath);
      blocksDone += 1;
      setProgress(
        {
          blocksDone,
          blocksTotal: blocks.length,
          message: `\u062C\u0627\u0631\u064A \u062A\u0631\u0645\u064A\u0632 \u0627\u0644\u0645\u0642\u0627\u0637\u0639 (${blocksDone}/${blocks.length})...`
        },
        Math.min(88, 8 + 78 * (framesDone / Math.max(1, framesTotal)) + 6 * (blocksDone / blocks.length))
      );
    }).catch((err) => {
      if (!encodeError) encodeError = err instanceof Error ? err : new Error(String(err));
      throw err;
    }).finally(async () => {
      await Promise.all(
        [...framePaths, listPath].map((p) => fsp2.rm(p, { force: true }).catch(() => {
        }))
      );
      runningEncodes.delete(task);
    });
    runningEncodes.add(task);
    task.catch(() => {
    });
  };
  const drainEncodes = async () => {
    while (runningEncodes.size > 0) {
      await Promise.allSettled(Array.from(runningEncodes));
    }
  };
  for (const block of blocks) {
    if (abort.aborted) throw new Error("ABORTED");
    if (encodeError) throw encodeError;
    while (runningEncodes.size >= encodeConcurrency) {
      await Promise.race(Array.from(runningEncodes).map((p) => p.catch(() => {
      })));
    }
    const fileIndex = partToFileIndex.get(block.partIndex) ?? 0;
    const fileLabel = groups[fileIndex]?.label || block.surahName;
    const listLines = [];
    const framePaths = [];
    let lastFramePath = "";
    for (let fi = 0; fi < block.segs.length; fi++) {
      if (abort.aborted) throw new Error("ABORTED");
      const seg = block.segs[fi];
      const bgInfo = getBackgroundAtTime(
        seg.timeMs + 500,
        request.backgrounds,
        request.bgLoopMode,
        totalMs
      );
      const bgImg = await backgroundStore.get(bgInfo.asset);
      renderStudioFrame({
        ctx,
        width,
        height,
        timeMs: seg.timeMs + 500,
        localBgSec: bgInfo.localTimeSec,
        mode: "quran",
        verse: seg.verse,
        hadithSlide: null,
        style: request.style,
        backgroundAsset: bgInfo.asset,
        bgImageElement: bgImg,
        crossfadeAlpha: bgInfo.crossfadeAlpha,
        reciterName: request.reciterName,
        translationDir
      });
      const jpg = canvas.toBuffer("image/jpeg", JPEG_QUALITY);
      const framePath = path2.join(framesDir, `b${block.id}_${fi}.jpg`);
      await fsp2.writeFile(framePath, jpg);
      framePaths.push(framePath);
      lastFramePath = framePath;
      let frameDurSec = seg.durMs / 1e3;
      if (fi === block.segs.length - 1) {
        frameDurSec = Math.max(0.04, frameDurSec - VFR_TAIL_EPS_SEC);
      }
      listLines.push(`file '${path2.basename(framePath)}'`, `duration ${frameDurSec.toFixed(3)}`);
      framesDone += 1;
      if (fi % 3 === 2 || fi === block.segs.length - 1) {
        setProgress(
          {
            status: "rendering",
            framesDone,
            framesTotal,
            currentPart: fileIndex + 1,
            currentPartLabel: fileLabel,
            message: `[${fileIndex + 1}/${totalFiles}] ${fileLabel} \u2014 \u062C\u0627\u0631\u064A \u062A\u0648\u0644\u064A\u062F \u0627\u0644\u0635\u0648\u0631 (${framesDone}/${framesTotal})...`
          },
          Math.min(86, 6 + 80 * (framesDone / Math.max(1, framesTotal)))
        );
        await tick();
      }
    }
    if (lastFramePath) {
      listLines.push(
        `file '${path2.basename(lastFramePath)}'`,
        `duration ${VFR_TAIL_EPS_SEC.toFixed(3)}`
      );
    }
    const listPath = path2.join(framesDir, `b${block.id}.txt`);
    await fsp2.writeFile(listPath, new TextEncoder().encode(listLines.join("\n")), "utf8");
    launchEncode(block, listPath, framePaths);
    await tick();
  }
  await drainEncodes();
  if (encodeError) throw encodeError;
  if (abort.aborted) throw new Error("ABORTED");
  if (blockPaths.size !== blocks.length) throw new Error("FFMPEG_EXIT_MISSING");
  setProgress({ status: "muxing", message: "\u062C\u0627\u0631\u064A \u062A\u062C\u0645\u064A\u0639 \u0627\u0644\u0645\u0644\u0641\u0627\u062A \u0627\u0644\u0646\u0647\u0627\u0626\u064A\u0629..." }, 90);
  const outDir = path2.join(record.dir, "out");
  await fsp2.mkdir(outDir, { recursive: true });
  for (let gi = 0; gi < groups.length; gi++) {
    if (abort.aborted) throw new Error("ABORTED");
    const group = groups[gi];
    const orderedBlockIds = group.parts.flatMap((p) => partBlockIds[p.index] || []);
    if (orderedBlockIds.length === 0) throw new Error("EMPTY_TIMELINE");
    const outPath = path2.join(outDir, `file_${gi}.mp4`);
    if (orderedBlockIds.length === 1) {
      await fsp2.rename(blockPaths.get(orderedBlockIds[0]), outPath);
    } else {
      const listPath = path2.join(outDir, `list_${gi}.txt`);
      const lines = orderedBlockIds.map((bid) => `file '${blockPaths.get(bid).replace(/'/g, "'\\''")}'`).join("\n");
      await fsp2.writeFile(listPath, new TextEncoder().encode(lines), "utf8");
      await runFfmpeg(
        ffmpeg,
        [
          "-y",
          "-hide_banner",
          "-loglevel",
          "error",
          "-f",
          "concat",
          "-safe",
          "0",
          "-i",
          listPath,
          "-c",
          "copy",
          "-movflags",
          "+faststart",
          outPath
        ],
        abort
      );
      await fsp2.rm(listPath, { force: true }).catch(() => {
      });
    }
    const stat = await fsp2.stat(outPath);
    const info = {
      index: gi,
      filename: group.filename,
      label: group.label,
      durationMs: group.durationMs,
      sizeBytes: stat.size,
      downloadUrl: `/api/export/quran/${record.id}/file/${gi}`
    };
    record.files.push({ info, filePath: outPath });
    record.status.completedFiles.push({ ...info });
    setProgress(
      {
        completedFiles: record.status.completedFiles.map((f) => ({ ...f })),
        currentPart: gi + 1,
        currentPartLabel: group.label,
        message: groups.length > 1 ? `\u062C\u0627\u0631\u064A \u062A\u062C\u0647\u064A\u0632 \u0627\u0644\u0645\u0644\u0641\u0627\u062A \u0627\u0644\u0646\u0647\u0627\u0626\u064A\u0629 (${gi + 1}/${groups.length}) \u2014 ${group.label}` : "\u062C\u0627\u0631\u064A \u062A\u062C\u0647\u064A\u0632 \u0627\u0644\u0645\u0644\u0641 \u0627\u0644\u0646\u0647\u0627\u0626\u064A..."
      },
      90 + 9 * ((gi + 1) / groups.length)
    );
  }
  await safeRm(framesDir);
  await safeRm(blocksDir);
  const savedCount = record.files.length;
  const doneMessage = savedCount > 1 ? `\u0627\u0643\u062A\u0645\u0644 \u0627\u0644\u062A\u0635\u062F\u064A\u0631: ${savedCount} \u0645\u0644\u0641 MP4 \u062C\u0627\u0647\u0632 \u0644\u0644\u062A\u062D\u0645\u064A\u0644.` : "\u0627\u0643\u062A\u0645\u0644 \u0625\u0646\u0634\u0627\u0621 \u0627\u0644\u0641\u064A\u062F\u064A\u0648 \u0628\u0646\u062C\u0627\u062D! \u062C\u0627\u0647\u0632 \u0644\u0644\u062A\u062D\u0645\u064A\u0644 \u0628\u0635\u064A\u063A\u0629 MP4.";
  record.status = {
    ...record.status,
    status: "completed",
    percent: 100,
    message: doneMessage,
    etaSeconds: 0,
    currentPart: totalFiles,
    finishedAt: Date.now()
  };
  scheduleJobCleanup(record, JOB_TTL_MS, true);
}

// src/server/githubActions.ts
var GH_API = "https://api.github.com";
var MAX_DISPATCH_BYTES = 58e3;
function trimmedEnv(...names) {
  for (const name of names) {
    const value = (process.env[name] || "").trim();
    if (value) return value;
  }
  return "";
}
function getRemoteRenderConfig() {
  const repo = trimmedEnv("GH_REPO", "GITHUB_REPOSITORY");
  const token = trimmedEnv("GH_TOKEN", "GITHUB_TOKEN");
  if (!repo || !token) return null;
  return {
    repo,
    workflow: trimmedEnv("GH_WORKFLOW_FILE") || "render-quran.yml",
    ref: trimmedEnv("GH_REF") || void 0,
    token
  };
}
function isRemoteRenderConfigured() {
  return getRemoteRenderConfig() !== null;
}
function remoteRunName(jobId) {
  return `quran-${jobId}`;
}
function remoteReleaseTag(jobId) {
  return `render-${jobId}`;
}
function ghHeaders(token) {
  return {
    Authorization: `Bearer ${token}`,
    Accept: "application/vnd.github+json",
    "X-GitHub-Api-Version": "2022-11-28",
    "Content-Type": "application/json",
    "User-Agent": "mishkat-quran-exporter"
  };
}
var cachedDefaultBranch = null;
async function resolveRef(cfg) {
  if (cfg.ref) return cfg.ref;
  if (cachedDefaultBranch && cachedDefaultBranch.repo === cfg.repo) return cachedDefaultBranch.branch;
  try {
    const res = await fetch(`${GH_API}/repos/${cfg.repo}`, { headers: ghHeaders(cfg.token) });
    if (res.ok) {
      const data = await res.json();
      if (data.default_branch) {
        cachedDefaultBranch = { repo: cfg.repo, branch: data.default_branch };
        return data.default_branch;
      }
    }
  } catch {
  }
  return "main";
}
function buildDispatchBody(request, jobId, ref) {
  let backgrounds = request.backgrounds;
  for (; ; ) {
    const candidate = { ...request, backgrounds };
    const body = JSON.stringify({ ref, inputs: { jobId, request: JSON.stringify(candidate) } });
    if (Buffer.byteLength(body, "utf8") <= MAX_DISPATCH_BYTES || backgrounds.length <= 1) {
      return body;
    }
    backgrounds = backgrounds.slice(0, Math.max(1, Math.floor(backgrounds.length / 2)));
  }
}
async function dispatchRemoteRender(request, jobId) {
  const cfg = getRemoteRenderConfig();
  if (!cfg) throw new Error("REMOTE_NOT_CONFIGURED");
  const ref = await resolveRef(cfg);
  const body = buildDispatchBody(request, jobId, ref);
  const res = await fetch(
    `${GH_API}/repos/${cfg.repo}/actions/workflows/${encodeURIComponent(cfg.workflow)}/dispatches`,
    { method: "POST", headers: ghHeaders(cfg.token), body }
  );
  if (!res.ok) {
    const detail = await res.text().catch(() => "");
    throw new Error(`REMOTE_DISPATCH_FAILED_${res.status}:${detail.slice(0, 200)}`);
  }
}
async function findRun(cfg, jobId) {
  const wanted = remoteRunName(jobId);
  const res = await fetch(
    `${GH_API}/repos/${cfg.repo}/actions/workflows/${encodeURIComponent(cfg.workflow)}/runs?per_page=50`,
    { headers: ghHeaders(cfg.token) }
  );
  if (!res.ok) return null;
  const data = await res.json();
  const runs = data.workflow_runs || [];
  return runs.find((r) => r.display_title === wanted || r.name === wanted) || null;
}
async function loadRunSteps(cfg, runId) {
  const res = await fetch(`${GH_API}/repos/${cfg.repo}/actions/runs/${runId}/jobs`, {
    headers: ghHeaders(cfg.token)
  });
  if (!res.ok) return [];
  const data = await res.json();
  for (const job of data.jobs || []) {
    if (job.steps && job.steps.length > 0) return job.steps;
  }
  return [];
}
var STEP_ANCHORS = {
  "Checkout code": 6,
  "Setup Node.js": 9,
  "Install dependencies": 14,
  "Render video": 88,
  "Publish release": 90,
  "Upload video files": 95,
  "Upload manifest": 98
};
function progressFromSteps(steps) {
  let percent = 3;
  let stage = "preparing";
  let renderStarted = false;
  let packagingStarted = false;
  for (const step of steps) {
    const name = step.name || "";
    const anchor = STEP_ANCHORS[name];
    if (step.status === "completed") {
      if (anchor !== void 0) percent = Math.max(percent, anchor);
      if (name === "Render video") renderStarted = true;
      if (name === "Publish release" || name === "Upload video files" || name === "Upload manifest") {
        packagingStarted = true;
      }
      continue;
    }
    if (step.status !== "in_progress") continue;
    if (name === "Render video") {
      renderStarted = true;
      percent = Math.max(percent, 16);
    } else if (name === "Publish release" || name === "Upload video files" || name === "Upload manifest") {
      packagingStarted = true;
      percent = Math.max(percent, 90);
    } else if (anchor !== void 0) {
      percent = Math.max(percent, Math.max(3, anchor - 4));
    } else {
      percent = Math.max(percent, 5);
    }
  }
  if (packagingStarted) stage = "muxing";
  else if (renderStarted) stage = "rendering";
  return { percent, stage };
}
async function loadReleaseFiles(cfg, jobId) {
  const tag = encodeURIComponent(remoteReleaseTag(jobId));
  const res = await fetch(`${GH_API}/repos/${cfg.repo}/releases/tags/${tag}`, {
    headers: ghHeaders(cfg.token)
  });
  if (!res.ok) return [];
  const release = await res.json();
  const assets = release.assets || [];
  const byName = new Map(assets.map((a) => [a.name, a]));
  const manifestAsset = byName.get("manifest.json");
  if (!manifestAsset) return [];
  const manifestRes = await fetch(manifestAsset.browser_download_url, {
    headers: { "User-Agent": "mishkat-quran-exporter" }
  });
  if (!manifestRes.ok) return [];
  const manifest = await manifestRes.json();
  const files = [];
  for (const entry of manifest.files || []) {
    const asset = byName.get(entry.assetName);
    const downloadUrl = asset?.browser_download_url || `https://github.com/${cfg.repo}/releases/download/${remoteReleaseTag(jobId)}/${entry.assetName}`;
    files.push({
      index: entry.index,
      filename: entry.filename,
      label: entry.label,
      durationMs: entry.durationMs || 0,
      sizeBytes: asset?.size ?? entry.sizeBytes ?? 0,
      downloadUrl
    });
  }
  return files;
}
function baseStatus(jobId, startedAt) {
  return {
    id: jobId,
    status: "preparing",
    percent: 2,
    message: "\u062C\u0627\u0631\u064A \u062A\u062C\u0647\u064A\u0632 \u0645\u0647\u0645\u0629 \u0627\u0644\u062A\u0635\u062F\u064A\u0631 \u0627\u0644\u0633\u062D\u0627\u0628\u064A\u0629...",
    etaSeconds: null,
    totalParts: 0,
    currentPart: 0,
    totalFiles: 0,
    completedFiles: [],
    startedAt
  };
}
async function getRemoteRenderStatus(jobId) {
  const now = Date.now();
  const cfg = getRemoteRenderConfig();
  if (!cfg) {
    const message = "\u0645\u062D\u0631\u0643 \u0627\u0644\u062A\u0635\u062F\u064A\u0631 \u0627\u0644\u0633\u062D\u0627\u0628\u064A \u063A\u064A\u0631 \u0645\u0647\u064A\u0623 \u0639\u0644\u0649 \u0647\u0630\u0627 \u0627\u0644\u062E\u0627\u062F\u0645.";
    return { ...baseStatus(jobId, now), status: "error", percent: 0, message, error: message };
  }
  const run = await findRun(cfg, jobId);
  if (!run) {
    return {
      ...baseStatus(jobId, now),
      percent: 3,
      message: "\u0641\u064A \u0627\u0646\u062A\u0638\u0627\u0631 \u062A\u0634\u063A\u064A\u0644 \u0633\u064A\u0631\u0641\u0631 \u0627\u0644\u062A\u0635\u062F\u064A\u0631 \u0627\u0644\u0633\u062D\u0627\u0628\u064A..."
    };
  }
  const startedAt = run.created_at ? Date.parse(run.created_at) || now : now;
  if (run.status === "completed") {
    if (run.conclusion === "success") {
      const files = await loadReleaseFiles(cfg, jobId);
      if (files.length === 0) {
        const message2 = "\u0627\u0646\u062A\u0647\u0649 \u0627\u0644\u062A\u0635\u062F\u064A\u0631 \u062F\u0648\u0646 \u0625\u0646\u062A\u0627\u062C \u0645\u0644\u0641. \u0623\u0639\u062F \u0627\u0644\u0645\u062D\u0627\u0648\u0644\u0629.";
        return { ...baseStatus(jobId, startedAt), status: "error", percent: 0, message: message2, error: message2 };
      }
      return {
        ...baseStatus(jobId, startedAt),
        status: "completed",
        percent: 100,
        message: files.length > 1 ? `\u0627\u0643\u062A\u0645\u0644 \u0627\u0644\u062A\u0635\u062F\u064A\u0631: ${files.length} \u0645\u0644\u0641 MP4 \u062C\u0627\u0647\u0632 \u0644\u0644\u062A\u062D\u0645\u064A\u0644.` : "\u0627\u0643\u062A\u0645\u0644 \u0625\u0646\u0634\u0627\u0621 \u0627\u0644\u0641\u064A\u062F\u064A\u0648 \u0628\u0646\u062C\u0627\u062D! \u062C\u0627\u0647\u0632 \u0644\u0644\u062A\u062D\u0645\u064A\u0644 \u0628\u0635\u064A\u063A\u0629 MP4.",
        etaSeconds: 0,
        totalParts: files.length,
        currentPart: files.length,
        totalFiles: files.length,
        completedFiles: files,
        finishedAt: Date.now()
      };
    }
    if (run.conclusion === "cancelled") {
      return {
        ...baseStatus(jobId, startedAt),
        status: "cancelled",
        percent: 0,
        message: "\u062A\u0645 \u0625\u0644\u063A\u0627\u0621 \u0639\u0645\u0644\u064A\u0629 \u0627\u0644\u062A\u0635\u062F\u064A\u0631",
        etaSeconds: null,
        finishedAt: Date.now()
      };
    }
    const message = "\u062A\u0639\u0630\u0631 \u0625\u0643\u0645\u0627\u0644 \u0639\u0645\u0644\u064A\u0629 \u0627\u0644\u062A\u0635\u062F\u064A\u0631 \u0639\u0644\u0649 \u0627\u0644\u0633\u064A\u0631\u0641\u0631. \u0623\u0639\u062F \u0627\u0644\u0645\u062D\u0627\u0648\u0644\u0629.";
    return {
      ...baseStatus(jobId, startedAt),
      status: "error",
      percent: 0,
      message,
      error: message,
      finishedAt: Date.now()
    };
  }
  if (run.status === "queued" || run.status === "requested" || run.status === "waiting" || run.status === "pending") {
    return {
      ...baseStatus(jobId, startedAt),
      percent: 5,
      message: "\u0633\u064A\u0631\u0641\u0631 \u0627\u0644\u062A\u0635\u062F\u064A\u0631 \u0641\u064A \u0642\u0627\u0626\u0645\u0629 \u0627\u0644\u0627\u0646\u062A\u0638\u0627\u0631..."
    };
  }
  const steps = await loadRunSteps(cfg, run.id);
  const { percent, stage } = progressFromSteps(steps);
  return {
    ...baseStatus(jobId, startedAt),
    status: stage,
    percent,
    message: stage === "muxing" ? "\u062C\u0627\u0631\u064A \u062A\u062C\u0647\u064A\u0632 \u0627\u0644\u0645\u0644\u0641\u0627\u062A \u0627\u0644\u0646\u0647\u0627\u0626\u064A\u0629 \u0648\u0631\u0641\u0639\u0647\u0627..." : stage === "rendering" ? "\u062C\u0627\u0631\u064A \u0625\u0646\u0634\u0627\u0621 \u0627\u0644\u0641\u064A\u062F\u064A\u0648 \u0639\u0644\u0649 \u0633\u064A\u0631\u0641\u0631 GitHub Actions..." : "\u062C\u0627\u0631\u064A \u062A\u062C\u0647\u064A\u0632 \u0633\u064A\u0631\u0641\u0631 \u0627\u0644\u062A\u0635\u062F\u064A\u0631...",
    currentPart: stage === "rendering" ? 1 : 0
  };
}
async function cancelRemoteRender(jobId) {
  const cfg = getRemoteRenderConfig();
  if (!cfg) return false;
  const run = await findRun(cfg, jobId);
  if (!run) return false;
  try {
    const res = await fetch(`${GH_API}/repos/${cfg.repo}/actions/runs/${run.id}/cancel`, {
      method: "POST",
      headers: ghHeaders(cfg.token)
    });
    return res.ok || res.status === 202;
  } catch {
    return false;
  }
}

// server.ts
dotenv.config({ override: true });
dotenv.config({ path: ".env.development.local", override: true });
var __filename = fileURLToPath(import.meta.url);
var __dirname = path3.dirname(__filename);
var ALLOWED_AUDIO_HOSTS = /* @__PURE__ */ new Set([
  "cdn.islamic.network",
  "everyayah.com",
  "www.everyayah.com",
  "verses.quran.foundation",
  "download.quranicaudio.com",
  "audio.qurancdn.com",
  "server11.mp3quran.net",
  "cdn.mp3quran.net"
]);
var ALLOWED_MEDIA_HOSTS = /* @__PURE__ */ new Set([
  "cdn.pixabay.com",
  "pixabay.com",
  "vod-progressive.akamaized.net",
  "i.vimeocdn.com"
]);
var ALLOWED_EDGE_MALE_VOICES = /* @__PURE__ */ new Set([
  "ar-SA-HamedNeural",
  "ar-AE-HamdanNeural",
  "ar-QA-MoazNeural",
  "ar-KW-FahedNeural",
  "ar-OM-AbdullahNeural",
  "ar-BH-AliNeural",
  "ar-JO-TaimNeural",
  "ar-EG-ShakirNeural",
  "ar-SY-LaithNeural",
  "ar-YE-SalehNeural",
  "ar-IQ-BasselNeural",
  "ar-LB-RamiNeural",
  "ar-LY-OmarNeural",
  "ar-MA-JamalNeural",
  "ar-DZ-IsmaelNeural",
  "ar-TN-HediNeural"
]);
var EDGE_VOICE_PITCH = {
  "ar-SA-HamedNeural": "+2Hz",
  "ar-AE-HamdanNeural": "-28Hz",
  "ar-QA-MoazNeural": "+18Hz",
  "ar-KW-FahedNeural": "-34Hz",
  "ar-OM-AbdullahNeural": "-10Hz",
  "ar-BH-AliNeural": "+26Hz",
  "ar-JO-TaimNeural": "+10Hz",
  "ar-EG-ShakirNeural": "-20Hz",
  "ar-SY-LaithNeural": "+6Hz",
  "ar-YE-SalehNeural": "-25Hz",
  "ar-IQ-BasselNeural": "+14Hz",
  "ar-LB-RamiNeural": "-6Hz",
  "ar-LY-OmarNeural": "+22Hz",
  "ar-MA-JamalNeural": "-15Hz",
  "ar-DZ-IsmaelNeural": "+30Hz",
  "ar-TN-HediNeural": "-3Hz"
};
var EDGE_VOICE_RATE = {
  "ar-SA-HamedNeural": 0,
  "ar-AE-HamdanNeural": -5,
  "ar-QA-MoazNeural": 3,
  "ar-KW-FahedNeural": -6,
  "ar-OM-AbdullahNeural": -3,
  "ar-BH-AliNeural": 4,
  "ar-JO-TaimNeural": 6,
  "ar-EG-ShakirNeural": -4,
  "ar-SY-LaithNeural": 2,
  "ar-YE-SalehNeural": -2,
  "ar-IQ-BasselNeural": 5,
  "ar-LB-RamiNeural": 1,
  "ar-LY-OmarNeural": 3,
  "ar-MA-JamalNeural": -1,
  "ar-DZ-IsmaelNeural": 4,
  "ar-TN-HediNeural": 2
};
var APP_TMP_ROOT = path3.join(os3.tmpdir(), "mishkat");
var ACCOUNTS_FILE = path3.join(APP_TMP_ROOT, "mishkat_accounts.json");
function hashAccountPassword(password, salt) {
  return crypto2.createHash("sha256").update(`${salt}:${password}`).digest("hex");
}
async function readAccounts() {
  try {
    const raw = await fs2.promises.readFile(ACCOUNTS_FILE, "utf8");
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}
async function writeAccounts(accounts) {
  await fs2.promises.mkdir(APP_TMP_ROOT, { recursive: true });
  await fs2.promises.writeFile(ACCOUNTS_FILE, JSON.stringify(accounts, null, 2), "utf8");
}
var PIXABAY_POOL_CACHE_FILE = path3.join(APP_TMP_ROOT, "mishkat_pixabay_pool_v7.json");
var PIXABAY_POOL_TTL_MS = 1e3 * 60 * 60 * 12;
var PIXABAY_PER_PAGE = 200;
var pixabayMasterPool = null;
var pixabayPoolLoadingPromise = null;
var lastEdgeTtsCallAt = 0;
var HADITH_BOOK_SOURCES = {
  bukhari: { edition: "ara-bukhari", label: "\u0635\u062D\u064A\u062D \u0627\u0644\u0628\u062E\u0627\u0631\u064A", approxCount: 7589 },
  muslim: { edition: "ara-muslim", label: "\u0635\u062D\u064A\u062D \u0645\u0633\u0644\u0645", approxCount: 7563 },
  tirmidhi: { edition: "ara-tirmidhi", label: "\u062C\u0627\u0645\u0639 \u0627\u0644\u062A\u0631\u0645\u0630\u064A", approxCount: 3998 },
  abudawud: { edition: "ara-abudawud", label: "\u0633\u0646\u0646 \u0623\u0628\u064A \u062F\u0627\u0648\u062F", approxCount: 5274 },
  nasai: { edition: "ara-nasai", label: "\u0633\u0646\u0646 \u0627\u0644\u0646\u0633\u0627\u0626\u064A", approxCount: 5765 },
  ibnmajah: { edition: "ara-ibnmajah", label: "\u0633\u0646\u0646 \u0627\u0628\u0646 \u0645\u0627\u062C\u0647", approxCount: 4343 },
  malik: { edition: "ara-malik", label: "\u0645\u0648\u0637\u0623 \u0645\u0627\u0644\u0643", approxCount: 1858 },
  nawawi40: { edition: "ara-nawawi", label: "\u0627\u0644\u0623\u0631\u0628\u0639\u0648\u0646 \u0627\u0644\u0646\u0648\u0648\u064A\u0629", approxCount: 42 },
  qudsi: { edition: "ara-qudsi", label: "\u0627\u0644\u0623\u062D\u0627\u062F\u064A\u062B \u0627\u0644\u0642\u062F\u0633\u064A\u0629", approxCount: 40 }
};
var EXTRA_SUNNAH_BOOK_SOURCES = {
  mishkat: {
    path: "other_books/mishkat_almasabih.json",
    label: "\u0645\u0634\u0643\u0627\u0629 \u0627\u0644\u0645\u0635\u0627\u0628\u064A\u062D",
    approxCount: 4428,
    defaultGrade: "\u0645\u062E\u0631\u062C \u0641\u064A \u0645\u0634\u0643\u0627\u0629 \u0627\u0644\u0645\u0635\u0627\u0628\u064A\u062D"
  },
  darimi: {
    path: "the_9_books/darimi.json",
    label: "\u0633\u0646\u0646 \u0627\u0644\u062F\u0627\u0631\u0645\u064A",
    approxCount: 3406,
    defaultGrade: "\u0645\u062E\u0631\u062C \u0641\u064A \u0633\u0646\u0646 \u0627\u0644\u062F\u0627\u0631\u0645\u064A"
  },
  riyad: {
    path: "other_books/riyad_assalihin.json",
    label: "\u0631\u064A\u0627\u0636 \u0627\u0644\u0635\u0627\u0644\u062D\u064A\u0646",
    approxCount: 1896,
    defaultGrade: "\u0645\u0646 \u0631\u064A\u0627\u0636 \u0627\u0644\u0635\u0627\u0644\u062D\u064A\u0646 \u0644\u0644\u0625\u0645\u0627\u0645 \u0627\u0644\u0646\u0648\u0648\u064A"
  },
  bulugh: {
    path: "other_books/bulugh_almaram.json",
    label: "\u0628\u0644\u0648\u063A \u0627\u0644\u0645\u0631\u0627\u0645",
    approxCount: 1767,
    defaultGrade: "\u0645\u0646 \u0628\u0644\u0648\u063A \u0627\u0644\u0645\u0631\u0627\u0645 \u0644\u0627\u0628\u0646 \u062D\u062C\u0631"
  },
  ahmad: {
    path: "the_9_books/ahmed.json",
    label: "\u0645\u0633\u0646\u062F \u0627\u0644\u0625\u0645\u0627\u0645 \u0623\u062D\u0645\u062F",
    approxCount: 1374,
    defaultGrade: "\u0645\u062E\u0631\u062C \u0641\u064A \u0645\u0633\u0646\u062F \u0627\u0644\u0625\u0645\u0627\u0645 \u0623\u062D\u0645\u062F"
  },
  adab: {
    path: "other_books/aladab_almufrad.json",
    label: "\u0627\u0644\u0623\u062F\u0628 \u0627\u0644\u0645\u0641\u0631\u062F \u0644\u0644\u0628\u062E\u0627\u0631\u064A",
    approxCount: 1326,
    defaultGrade: "\u0645\u062E\u0631\u062C \u0641\u064A \u0627\u0644\u0623\u062F\u0628 \u0627\u0644\u0645\u0641\u0631\u062F \u0644\u0644\u0628\u062E\u0627\u0631\u064A"
  },
  shamail: {
    path: "other_books/shamail_muhammadiyah.json",
    label: "\u0627\u0644\u0634\u0645\u0627\u0626\u0644 \u0627\u0644\u0645\u062D\u0645\u062F\u064A\u0629",
    approxCount: 402,
    defaultGrade: "\u0645\u0646 \u0627\u0644\u0634\u0645\u0627\u0626\u0644 \u0627\u0644\u0645\u062D\u0645\u062F\u064A\u0629 \u0644\u0644\u062A\u0631\u0645\u0630\u064A"
  },
  dehlawi: {
    path: "forties/shahwaliullah40.json",
    label: "\u0627\u0644\u0623\u0631\u0628\u0639\u0648\u0646 \u0627\u0644\u062F\u0647\u0644\u0648\u064A\u0629",
    approxCount: 40,
    defaultGrade: "\u0627\u0644\u0623\u0631\u0628\u0639\u0648\u0646 \u0644\u0648\u0644\u064A \u0627\u0644\u0644\u0647 \u0627\u0644\u062F\u0647\u0644\u0648\u064A"
  }
};
var ALL_HADITH_BOOK_KEYS = Object.keys(HADITH_BOOK_SOURCES);
var ALL_EXTRA_SUNNAH_BOOK_KEYS = Object.keys(EXTRA_SUNNAH_BOOK_SOURCES);
var HADITH_CACHE_DIR = path3.join(APP_TMP_ROOT, "mishkat_hadiths");
var TTS_CACHE_DIR = path3.join(APP_TMP_ROOT, "mishkat_tts_cache");
var hadithMemoryCache = /* @__PURE__ */ new Map();
var hadithLoadingPromises = /* @__PURE__ */ new Map();
var hadeethEncCache = null;
function isSafeExternalUrl(rawUrl, allowedHosts) {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== "https:") return null;
    const host = parsed.hostname.toLowerCase();
    if (host === "localhost" || host === "127.0.0.1" || host === "::1" || host.startsWith("10.") || host.startsWith("192.168.") || host.startsWith("169.254.") || /^172\.(1[6-9]|2\d|3[0-1])\./.test(host)) {
      return null;
    }
    if (!allowedHosts.has(host)) return null;
    return parsed;
  } catch {
    return null;
  }
}
function normalizeArabic(text) {
  return (text || "").replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED]/g, "").replace(/[أإآٱ]/g, "\u0627").replace(/ة/g, "\u0647").replace(/ى/g, "\u064A").replace(/ؤ/g, "\u0648").replace(/ئ/g, "\u064A").replace(/[^\u0600-\u06FF0-9a-zA-Z\s]/g, " ").replace(/\s+/g, " ").trim().toLowerCase();
}
function cleanTextForTts(text) {
  return cleanArabicHadithForSpeech(text);
}
function mapEdgeMaleVoice(rawVoice) {
  const candidate = rawVoice.trim();
  if (ALLOWED_EDGE_MALE_VOICES.has(candidate)) {
    return candidate;
  }
  const lower = candidate.toLowerCase();
  if (lower.includes("hamdan") || lower.includes("ae")) return "ar-AE-HamdanNeural";
  if (lower.includes("moaz") || lower.includes("qa")) return "ar-QA-MoazNeural";
  if (lower.includes("fahed") || lower.includes("fahad") || lower.includes("kw")) return "ar-KW-FahedNeural";
  if (lower.includes("abdullah") || lower.includes("om")) return "ar-OM-AbdullahNeural";
  if (lower.includes("ali") || lower.includes("bh")) return "ar-BH-AliNeural";
  if (lower.includes("taim") || lower.includes("jo")) return "ar-JO-TaimNeural";
  if (lower.includes("shakir") || lower.includes("eg")) return "ar-EG-ShakirNeural";
  if (lower.includes("laith") || lower.includes("sy")) return "ar-SY-LaithNeural";
  if (lower.includes("saleh") || lower.includes("ye")) return "ar-YE-SalehNeural";
  return "ar-SA-HamedNeural";
}
function splitArabicIntoTtsChunks(text, maxLen = 175) {
  const chunks = [];
  const sentences = text.split(/(?<=[.،؛:؟!])\s+/).map((s) => s.trim()).filter(Boolean);
  let current = "";
  for (const s of sentences) {
    if (s.length > maxLen) {
      if (current) {
        chunks.push(current);
        current = "";
      }
      const words = s.split(/\s+/);
      let line = "";
      for (const w of words) {
        if ((line + " " + w).trim().length > maxLen) {
          if (line) chunks.push(line.trim());
          line = w;
        } else {
          line = `${line} ${w}`.trim();
        }
      }
      if (line) chunks.push(line.trim());
    } else if ((current + " " + s).trim().length > maxLen) {
      if (current) chunks.push(current.trim());
      current = s;
    } else {
      current = `${current} ${s}`.trim();
    }
  }
  if (current) chunks.push(current.trim());
  return chunks.length > 0 ? chunks : [text.slice(0, maxLen)];
}
async function synthesizeEdgeTtsFree(text, voice, rate, pitch) {
  const now = Date.now();
  const waitMs = Math.max(0, 220 - (now - lastEdgeTtsCallAt));
  if (waitMs > 0) {
    await new Promise((r) => setTimeout(r, waitMs));
  }
  lastEdgeTtsCallAt = Date.now();
  let lastErr;
  for (let attempt = 0; attempt < 4; attempt++) {
    try {
      const tts = new EdgeTTS();
      await Promise.race([
        tts.synthesize(text, voice, { rate, pitch }),
        new Promise((_, reject) => setTimeout(() => reject(new Error("EdgeTTS timeout")), 12e3))
      ]);
      const buf = tts.toBuffer();
      if (buf && buf.length > 1e3) return buf;
      throw new Error("Empty audio buffer from EdgeTTS");
    } catch (err) {
      lastErr = err;
      if (attempt < 3) {
        const message = err instanceof Error ? err.message : "";
        const throttled = message.includes("429");
        await new Promise((r) => setTimeout(r, (throttled ? 1400 : 500) * (attempt + 1)));
      }
    }
  }
  throw lastErr instanceof Error ? lastErr : new Error("EdgeTTS failed");
}
async function synthesizeGoogleFreeFallback(text) {
  const chunks = splitArabicIntoTtsChunks(text, 175);
  const buffers = [];
  for (const chunk of chunks) {
    const url = `https://translate.google.com/translate_tts?ie=UTF-8&tl=ar&client=tw-ob&q=${encodeURIComponent(
      chunk
    )}`;
    const resp = await fetchWithTimeout2(
      url,
      {
        headers: {
          "User-Agent": "Mozilla/5.0"
        }
      },
      9e3
    );
    if (!resp.ok) return null;
    const arr = Buffer.from(await resp.arrayBuffer());
    if (arr.length > 400) buffers.push(arr);
  }
  if (buffers.length === 0) return null;
  return Buffer.concat(buffers);
}
var ISLAMIC_BLOCKED_MEDIA_REGEX = new RegExp(
  "\\b(" + [
    // Non-Islamic religious buildings, symbols, figures, holidays
    "church",
    "churches",
    "cathedral",
    "cathedrals",
    "chapel",
    "chapels",
    "cross",
    "crosses",
    "crucifix",
    "jesus",
    "christ",
    "christian",
    "christianity",
    "catholic",
    "orthodox",
    "protestant",
    "bible",
    "gospel",
    "christmas",
    "xmas",
    "easter",
    "santa",
    "reindeer",
    "nativity",
    "angel",
    "angels",
    "virgin",
    "mary",
    "madonna",
    "saint",
    "saints",
    "priest",
    "nun",
    "nuns",
    "monk",
    "monks",
    "pope",
    "altar",
    "pew",
    "steeple",
    "belfry",
    "abbey",
    "monastery",
    "convent",
    "vatican",
    "hymn",
    "rosary",
    "stained glass",
    "mistletoe",
    "wreath",
    "holly",
    "bauble",
    "ornament",
    "advent",
    "lent",
    "baptism",
    "communion",
    "chalice",
    "temple",
    "temples",
    "buddha",
    "buddhist",
    "buddhism",
    "hindu",
    "hinduism",
    "shiva",
    "ganesh",
    "ganesha",
    "krishna",
    "vishnu",
    "pagoda",
    "shrine",
    "statue",
    "statues",
    "idol",
    "idols",
    "sculpture",
    "sculptures",
    "synagogue",
    "torah",
    "menorah",
    "jewish",
    "hanukkah",
    "shaman",
    "tarot",
    "witch",
    "witchcraft",
    "halloween",
    "pumpkin",
    "skull",
    "skulls",
    "skeleton",
    "zombie",
    "vampire",
    "devil",
    "demon",
    "satan",
    "hell",
    "grave",
    "graves",
    "graveyard",
    "cemetery",
    "tombstone",
    "headstone",
    "coffin",
    "funeral",
    "ghost",
    "spooky",
    "horror",
    "haunted",
    "yoga",
    "meditation",
    "zen",
    "karma",
    "chakra",
    "aura",
    "horoscope",
    "zodiac",
    "magic",
    "magical",
    "fairy",
    "fairies",
    "mermaid",
    "unicorn",
    "dragon",
    "mythology",
    "goddess",
    "deity",
    "worship",
    "prayer flag",
    "incense",
    "lotus buddha",
    "monument",
    "memorial",
    "obelisk",
    "castle",
    "catacomb",
    "pantheon",
    // People, women, romance, nudity, fashion
    "woman",
    "women",
    "girl",
    "girls",
    "lady",
    "ladies",
    "female",
    "bikini",
    "swimsuit",
    "lingerie",
    "underwear",
    "nude",
    "naked",
    "sexy",
    "sensual",
    "erotic",
    "porn",
    "kiss",
    "kissing",
    "couple",
    "couples",
    "lover",
    "lovers",
    "romance",
    "romantic",
    "valentine",
    "wedding",
    "bride",
    "groom",
    "hug",
    "hugging",
    "makeup",
    "fashion",
    "dress",
    "skirt",
    "model",
    "models",
    "selfie",
    "portrait",
    "portraits",
    "face",
    "faces",
    "body",
    "skin",
    "barefoot",
    "legs",
    "thigh",
    "cleavage",
    "beauty",
    "glamour",
    "man",
    "men",
    "boy",
    "boys",
    "child",
    "children",
    "kid",
    "kids",
    "baby",
    "family",
    "people",
    "person",
    "human",
    "humans",
    "crowd",
    "hiker",
    "hikers",
    "hiking",
    "tourist",
    "tourists",
    "traveler",
    "swimmer",
    "surfer",
    "surfing",
    "runner",
    "jogger",
    "climber",
    "cyclist",
    "silhouette",
    // Music, dancing, partying, alcohol, smoking, gambling
    "dance",
    "dancing",
    "dancer",
    "ballet",
    "party",
    "parties",
    "club",
    "nightclub",
    "dj",
    "concert",
    "music",
    "musical",
    "guitar",
    "piano",
    "violin",
    "drum",
    "drums",
    "singer",
    "singing",
    "band",
    "festival",
    "carnival",
    "wine",
    "beer",
    "alcohol",
    "champagne",
    "whiskey",
    "vodka",
    "cocktail",
    "bar",
    "pub",
    "tavern",
    "drunk",
    "vineyard",
    "winery",
    "brewery",
    "cigarette",
    "cigarettes",
    "smoking",
    "tobacco",
    "vape",
    "hookah",
    "cigar",
    "casino",
    "poker",
    "gamble",
    "gambling",
    "dice",
    "roulette",
    // Animals forbidden/inappropriate for Islamic studio background focus
    "pig",
    "pigs",
    "pork",
    "bacon",
    "swine",
    "boar",
    "ham",
    "piglet",
    "dog",
    "dogs",
    "puppy",
    "puppies",
    "hound",
    "husky",
    "bulldog",
    "shepherd",
    "wolf",
    // Urban/misc clutter not fitting pure calm nature
    "weapon",
    "gun",
    "rifle",
    "war",
    "soldier",
    "army",
    "tank",
    "blood",
    "murder",
    "city",
    "cities",
    "cityscape",
    "cityscapes",
    "town",
    "towns",
    "townscape",
    "roadtrip",
    "skyscraper",
    "nightlife",
    "neon",
    "casino",
    "flag",
    "flags",
    "halloween",
    "christmas tree",
    "santa claus",
    "easter egg",
    "stained-glass",
    // Fantasy / outer-space renders that do not fit calm nature
    "alien",
    "aliens",
    "extraterrestrial",
    "astronaut",
    "astronauts",
    "planet",
    "planets",
    "jupiter",
    "saturn",
    "mars",
    "ufo",
    "space",
    "outer space",
    "fantasy",
    "wyvern",
    "scifi",
    // Man-made structures and vehicles so backgrounds stay pure calm nature
    "boat",
    "boats",
    "ship",
    "ships",
    "vessel",
    "sailboat",
    "yacht",
    "ferry",
    "kayak",
    "canoe",
    "pier",
    "dock",
    "jetty",
    "lighthouse",
    "bridge",
    "road",
    "highway",
    "railway",
    "train",
    "car",
    "cars",
    "truck",
    "bus",
    "airplane",
    "plane",
    "helicopter",
    "windmill",
    "tower",
    "building",
    "buildings",
    "village",
    "house",
    "houses",
    "hut",
    "cabin",
    "cottage",
    "barn",
    "farm",
    "fence",
    "lamp",
    "lantern",
    "street",
    "bench",
    "playground"
  ].map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|") + ")\\b",
  "i"
);
var PURE_NATURE_ALLOW_REGEX = /\b(nature|landscape|mountain|mountains|forest|tree|trees|pine|rain|raining|waterfall|river|stream|lake|pond|ocean|sea|wave|waves|coast|shore|beach|sky|cloud|clouds|sunset|sunrise|dawn|dusk|twilight|star|stars|starry|milky way|galaxy|cosmos|moon|night|fog|mist|desert|dune|dunes|sand|meadow|valley|canyon|cliff|rock|rocks|water|droplet|drops|leaf|leaves|autumn|winter|snow|ice|storm|lightning|horizon|wilderness|creek|brook|falls|aurora|rainforest|woods|jungle|sunlight|sunbeam|rainbow|grass|hills|peak|peaks|glacier|fjord|island|field|blossom|flower|flowers|calm|peaceful)\b/i;
var ISLAMIC_BLOCKED_MEDIA_COMPOUND_REGEX = /(boats?|ships?|houses?|villages?|towers?|bridges?|buildings?|lighthouses?|castles?|cottages?|cabins?|huts?|docks?|piers?|jett?y|vessels?|trains?|planes?|cars?|roads?)\b/i;
function isHalalNatureAsset(tags) {
  const clean = (tags || "").toLowerCase();
  if (!clean) return false;
  if (ISLAMIC_BLOCKED_MEDIA_REGEX.test(clean)) return false;
  if (ISLAMIC_BLOCKED_MEDIA_COMPOUND_REGEX.test(clean)) return false;
  return PURE_NATURE_ALLOW_REGEX.test(clean);
}
function isHalalPoolAsset(asset) {
  if (asset.source !== "pixabay") return true;
  return isHalalNatureAsset(`${asset.title} ${asset.category}`);
}
function isBlockedMediaQuery(query) {
  const clean = query.toLowerCase().trim();
  if (!clean) return false;
  return ISLAMIC_BLOCKED_MEDIA_REGEX.test(clean);
}
var PIXABAY_NATURE_QUERIES = [
  { q: "calm nature landscape", category: "nature", pages: 3 },
  { q: "green forest sunlight", category: "forest", pages: 2 },
  { q: "misty pine forest", category: "forest", pages: 2 },
  { q: "rain drops leaves", category: "rain", pages: 2 },
  { q: "ocean waves sunset", category: "ocean", pages: 2 },
  { q: "calm sea horizon", category: "ocean", pages: 2 },
  { q: "waterfall stream rocks", category: "waterfall", pages: 2 },
  { q: "sky twilight clouds", category: "sky", pages: 2 },
  { q: "golden sunrise sky", category: "sky", pages: 2 },
  { q: "starry night sky milky way", category: "night", pages: 2 },
  { q: "aurora borealis night sky", category: "night", pages: 1 },
  { q: "clouds mountain mist", category: "clouds", pages: 2 },
  { q: "mountains fog peaks", category: "mountains", pages: 2 },
  { q: "snowy mountain peaks", category: "mountains", pages: 2 },
  { q: "desert sand dunes sunset", category: "desert", pages: 2 },
  { q: "river lake reflection", category: "nature", pages: 2 },
  { q: "meadow flowers sunrise", category: "nature", pages: 2 },
  { q: "autumn forest path", category: "forest", pages: 2 },
  { q: "waterfall forest", category: "waterfall", pages: 1 },
  { q: "rainy window leaves", category: "rain", pages: 1 }
];
var PIXABAY_MASTER_QUERIES = PIXABAY_NATURE_QUERIES.flatMap(
  (spec) => Array.from({ length: spec.pages }, (_, idx) => ({
    q: spec.q,
    category: spec.category,
    page: idx + 1
  }))
);
function mapPixabayVideoHit(h, category) {
  if (!isHalalNatureAsset(h.tags)) return null;
  const vidFile = h.videos?.medium?.url ? h.videos.medium : h.videos?.large?.url ? h.videos.large : h.videos?.small;
  const vidUrl = vidFile?.url;
  if (!vidUrl) return null;
  const thumb = h.videos?.medium?.thumbnail || h.videos?.small?.thumbnail || "";
  return {
    id: `pixabay-vid-${h.id}`,
    type: "video",
    category,
    title: h.tags ? `\u0641\u064A\u062F\u064A\u0648: ${h.tags.split(",").slice(0, 3).map((s) => s.trim()).join(" \xB7 ")}` : `\u0641\u064A\u062F\u064A\u0648 \u0637\u0628\u064A\u0639\u064A (${h.duration} \u062B)`,
    url: `/api/proxy/media?url=${encodeURIComponent(vidUrl)}`,
    previewUrl: thumb ? `/api/proxy/media?url=${encodeURIComponent(thumb)}` : "",
    durationSec: Math.max(5, h.duration || 20),
    source: "pixabay",
    aspectHint: vidFile && vidFile.height > vidFile.width ? "portrait" : "landscape"
  };
}
function mapPixabayImageHit(img, category) {
  if (!img.largeImageURL || !isHalalNatureAsset(img.tags)) return null;
  const thumbSource = img.previewURL || img.webformatURL || img.largeImageURL;
  return {
    id: `pixabay-img-${img.id}`,
    type: "image",
    category,
    title: img.tags?.split(",").slice(0, 3).map((s) => s.trim()).join(" \xB7 ") || "\u0635\u0648\u0631\u0629 \u0637\u0628\u064A\u0639\u064A\u0629",
    url: `/api/proxy/media?url=${encodeURIComponent(img.largeImageURL)}`,
    previewUrl: `/api/proxy/media?url=${encodeURIComponent(thumbSource)}`,
    durationSec: 45,
    source: "pixabay",
    aspectHint: img.imageHeight > img.imageWidth ? "portrait" : "landscape"
  };
}
async function fetchPixabayBatch(pixabayKey, q, category, page = 1, perPage = PIXABAY_PER_PAGE) {
  const results = [];
  const safePerPage = Math.max(3, Math.min(PIXABAY_PER_PAGE, perPage));
  const [vidRes, imgRes] = await Promise.all([
    fetchWithTimeout2(
      `https://pixabay.com/api/videos/?key=${encodeURIComponent(
        pixabayKey
      )}&q=${encodeURIComponent(q)}&category=nature&page=${page}&per_page=${safePerPage}&safesearch=true`,
      {},
      1e4
    ).catch(() => null),
    fetchWithTimeout2(
      `https://pixabay.com/api/?key=${encodeURIComponent(
        pixabayKey
      )}&q=${encodeURIComponent(q)}&image_type=photo&category=nature&page=${page}&per_page=${safePerPage}&safesearch=true`,
      {},
      1e4
    ).catch(() => null)
  ]);
  if (vidRes && vidRes.ok) {
    try {
      const pxData = await vidRes.json();
      for (const h of pxData.hits || []) {
        const mapped = mapPixabayVideoHit(h, category);
        if (mapped) results.push(mapped);
      }
    } catch {
    }
  } else if (vidRes) {
    console.warn("Pixabay video batch failed:", q, vidRes.status);
  }
  if (imgRes && imgRes.ok) {
    try {
      const imgData = await imgRes.json();
      for (const img of imgData.hits || []) {
        const mapped = mapPixabayImageHit(img, category);
        if (mapped) results.push(mapped);
      }
    } catch {
    }
  } else if (imgRes) {
    console.warn("Pixabay image batch failed:", q, imgRes.status);
  }
  return results;
}
async function loadPixabayMasterPool() {
  if (pixabayMasterPool && Date.now() - pixabayMasterPool.timestamp < PIXABAY_POOL_TTL_MS && pixabayMasterPool.items.length >= 200) {
    return pixabayMasterPool.items;
  }
  try {
    if (fs2.existsSync(PIXABAY_POOL_CACHE_FILE)) {
      const stat = fs2.statSync(PIXABAY_POOL_CACHE_FILE);
      if (Date.now() - stat.mtimeMs < PIXABAY_POOL_TTL_MS && stat.size > 5e4) {
        const raw = await fs2.promises.readFile(PIXABAY_POOL_CACHE_FILE, "utf8");
        const parsed = JSON.parse(raw);
        const halalPool = Array.isArray(parsed) ? parsed.filter(isHalalPoolAsset) : [];
        if (halalPool.length >= 200) {
          pixabayMasterPool = { timestamp: stat.mtimeMs, items: halalPool };
          return halalPool;
        }
      }
    }
  } catch {
  }
  if (pixabayPoolLoadingPromise) {
    return pixabayPoolLoadingPromise;
  }
  const pixabayKey = (process.env.PIXABAY_API_KEY || "").trim();
  if (!pixabayKey) return [];
  pixabayPoolLoadingPromise = (async () => {
    const dedup = /* @__PURE__ */ new Map();
    for (let i = 0; i < PIXABAY_MASTER_QUERIES.length; i += 6) {
      const wave = PIXABAY_MASTER_QUERIES.slice(i, i + 6);
      const batchResults = await Promise.all(
        wave.map((spec) => fetchPixabayBatch(pixabayKey, spec.q, spec.category, spec.page))
      );
      for (const list of batchResults) {
        for (const item of list) {
          if (!isHalalPoolAsset(item)) continue;
          if (!dedup.has(item.id)) {
            dedup.set(item.id, item);
          }
        }
      }
    }
    const videos = [];
    const photos = [];
    for (const item of dedup.values()) {
      if (item.type === "video") videos.push(item);
      else photos.push(item);
    }
    const interleaved = [];
    let vi = 0;
    let pi = 0;
    while (vi < videos.length || pi < photos.length) {
      if (vi < videos.length) interleaved.push(videos[vi++]);
      if (vi < videos.length) interleaved.push(videos[vi++]);
      if (pi < photos.length) interleaved.push(photos[pi++]);
    }
    if (interleaved.length > 0) {
      pixabayMasterPool = { timestamp: Date.now(), items: interleaved };
      await fs2.promises.writeFile(PIXABAY_POOL_CACHE_FILE, JSON.stringify(interleaved), "utf8").catch(() => {
      });
    }
    return interleaved;
  })();
  try {
    return await pixabayPoolLoadingPromise;
  } finally {
    pixabayPoolLoadingPromise = null;
  }
}
async function fetchWithTimeout2(url, options = {}, timeoutMs = 8e3) {
  const controller = new AbortController();
  const id = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } finally {
    clearTimeout(id);
  }
}
var NARRATOR_NAME_RE = /عَنْ\s+([\u0600-\u06FF\u0650-\u065F\u0670\s]{3,28}?)\s*(?:رَضِيَ|رَضِىَ|رَضِي|قَالَ|قَالَتْ|قَالَت|أَنَّهُ|أَنَّهَا|أَنَّ|سَمِعْتُ|يَقُولُ|سَأَلَ|:)/;
var NON_NAME_TOKENS = /(قال|حدث|أخبر|سمع|عن|إلى|في|من|بن|سأل|روى|ذكر)/;
function stripTashkeel(text) {
  return text.replace(/[\u064B-\u065F\u0670]/g, "");
}
function extractNarratorAndTitle(text, bookLabel, num) {
  const clean = text.replace(/\s+/g, " ").trim();
  let narrator = "";
  const m = clean.match(NARRATOR_NAME_RE);
  if (m && m[1]) {
    const candidate = stripTashkeel(m[1]).replace(/\s+/g, " ").trim();
    const wordCount = candidate.split(" ").filter(Boolean).length;
    const barsName = NON_NAME_TOKENS.test(stripTashkeel(candidate).replace(/بن/g, ""));
    if (candidate.length >= 3 && candidate.length <= 26 && wordCount <= 5 && !barsName) {
      narrator = candidate;
    }
  }
  if (!narrator) narrator = `\u0645\u0646 ${bookLabel}`;
  let matn = clean;
  const quoteIdx = clean.search(/[:»]|قال\s|قَالَ\s|قَالَتْ\s/);
  if (quoteIdx > 0 && quoteIdx < clean.length - 8) {
    matn = clean.slice(quoteIdx + 1).trim();
  }
  const matnClean = stripTashkeel(matn).replace(/^(?:و?حدثنا|و?حدثني|أخبرنا|أخبرني|عن|قال|قالت)\s+/, "").replace(/^\W+/, "").trim();
  const words = matnClean.split(" ").filter(Boolean).slice(0, 9).join(" ");
  const title = words.length > 60 ? `${words.slice(0, 60)}\u2026` : words || `${bookLabel} \u2014 \u062D\u062F\u064A\u062B ${num}`;
  return { narrator, title };
}
async function loadFawazHadithBook(bookId) {
  if (hadithMemoryCache.has(bookId)) {
    return hadithMemoryCache.get(bookId);
  }
  const inFlight = hadithLoadingPromises.get(bookId);
  if (inFlight) return inFlight;
  const task = (async () => {
    const meta = HADITH_BOOK_SOURCES[bookId];
    await fs2.promises.mkdir(HADITH_CACHE_DIR, { recursive: true });
    const cacheFile = path3.join(HADITH_CACHE_DIR, `${meta.edition}.json`);
    let rawJsonText = null;
    try {
      if (fs2.existsSync(cacheFile) && fs2.statSync(cacheFile).size > 2e3) {
        rawJsonText = await fs2.promises.readFile(cacheFile, "utf8");
      }
    } catch {
      rawJsonText = null;
    }
    if (!rawJsonText) {
      const url = `https://cdn.jsdelivr.net/gh/fawazahmed0/hadith-api@1/editions/${meta.edition}.min.json`;
      const resp = await fetchWithTimeout2(url, {}, 2e4);
      if (!resp.ok) {
        throw new Error(`HTTP ${resp.status} for ${meta.edition}`);
      }
      rawJsonText = await resp.text();
      await fs2.promises.writeFile(cacheFile, rawJsonText, "utf8").catch(() => {
      });
    }
    const parsed = JSON.parse(rawJsonText);
    const list = parsed.hadiths || [];
    const items = [];
    for (let i = 0; i < list.length; i++) {
      const h = list[i];
      const text = (h.text || "").replace(/[\u200B-\u200F\u061C\uFEFF\u00A0]/g, " ").replace(/\s+/g, " ").trim();
      if (text.length < 18) continue;
      const num = String(h.hadithnumber ?? h.arabicnumber ?? i + 1);
      const gradeStr = bookId === "bukhari" ? "\u0631\u0648\u0627\u0647 \u0627\u0644\u0628\u062E\u0627\u0631\u064A (\u0635\u062D\u064A\u062D)" : bookId === "muslim" ? "\u0631\u0648\u0627\u0647 \u0645\u0633\u0644\u0645 (\u0635\u062D\u064A\u062D)" : h.grades && h.grades.length > 0 && h.grades[0].grade ? `${h.grades[0].grade}` : `\u0645\u062E\u0631\u062C \u0641\u064A ${meta.label}`;
      const { narrator, title } = extractNarratorAndTitle(text, meta.label, num);
      items.push({
        id: `${bookId}-${num}-${i}`,
        bookId,
        bookName: meta.label,
        number: num,
        title,
        text,
        narrator,
        grade: gradeStr,
        topics: [meta.label]
      });
    }
    hadithMemoryCache.set(bookId, items);
    return items;
  })();
  hadithLoadingPromises.set(bookId, task);
  try {
    return await task;
  } finally {
    hadithLoadingPromises.delete(bookId);
  }
}
async function loadExtraSunnahBook(bookId) {
  if (hadithMemoryCache.has(bookId)) {
    return hadithMemoryCache.get(bookId);
  }
  const inFlight = hadithLoadingPromises.get(bookId);
  if (inFlight) return inFlight;
  const task = (async () => {
    const meta = EXTRA_SUNNAH_BOOK_SOURCES[bookId];
    await fs2.promises.mkdir(HADITH_CACHE_DIR, { recursive: true });
    const cacheFile = path3.join(HADITH_CACHE_DIR, `sunnah_${bookId}.json`);
    let rawJsonText = null;
    try {
      if (fs2.existsSync(cacheFile) && fs2.statSync(cacheFile).size > 2e3) {
        rawJsonText = await fs2.promises.readFile(cacheFile, "utf8");
      }
    } catch {
      rawJsonText = null;
    }
    if (!rawJsonText) {
      const url = `https://cdn.jsdelivr.net/gh/AhmedBaset/hadith-json@main/db/by_book/${meta.path}`;
      const resp = await fetchWithTimeout2(url, {}, 2e4);
      if (!resp.ok) {
        throw new Error(`HTTP ${resp.status} for ${bookId}`);
      }
      rawJsonText = await resp.text();
      await fs2.promises.writeFile(cacheFile, rawJsonText, "utf8").catch(() => {
      });
    }
    const parsed = JSON.parse(rawJsonText);
    const chapterMap = /* @__PURE__ */ new Map();
    for (const ch of parsed.chapters || []) {
      if (typeof ch.id === "number" && ch.arabic) {
        chapterMap.set(ch.id, ch.arabic.replace(/[\u200B-\u200F\u061C\uFEFF\u00A0ـ]+/g, " ").replace(/\s+/g, " ").trim());
      }
    }
    const list = parsed.hadiths || [];
    const items = [];
    for (let i = 0; i < list.length; i++) {
      const h = list[i];
      const text = (h.arabic || "").replace(/[\u200B-\u200F\u061C\uFEFF\u00A0]/g, " ").replace(/\s+/g, " ").trim();
      if (text.length < 18) continue;
      const num = String(h.idInBook ?? h.id ?? i + 1);
      const chapterName = typeof h.chapterId === "number" && chapterMap.get(h.chapterId) || meta.label;
      const { narrator, title } = extractNarratorAndTitle(text, meta.label, num);
      items.push({
        id: `${bookId}-${num}-${i}`,
        bookId,
        bookName: meta.label,
        number: num,
        title,
        text,
        narrator,
        grade: meta.defaultGrade,
        topics: [meta.label, chapterName].filter(Boolean)
      });
    }
    hadithMemoryCache.set(bookId, items);
    return items;
  })();
  hadithLoadingPromises.set(bookId, task);
  try {
    return await task;
  } finally {
    hadithLoadingPromises.delete(bookId);
  }
}
async function loadHadeethEncSample() {
  if (hadeethEncCache && Date.now() - hadeethEncCache.timestamp < 1e3 * 60 * 60 * 6) {
    return hadeethEncCache.items;
  }
  const cacheFile = path3.join(HADITH_CACHE_DIR, "hadeethenc_cat.json");
  try {
    await fs2.promises.mkdir(HADITH_CACHE_DIR, { recursive: true });
    if (fs2.existsSync(cacheFile) && fs2.statSync(cacheFile).size > 2e3) {
      const parsed = JSON.parse(await fs2.promises.readFile(cacheFile, "utf8"));
      if (Array.isArray(parsed) && parsed.length > 50) {
        hadeethEncCache = { timestamp: Date.now(), items: parsed };
        return parsed;
      }
    }
  } catch {
  }
  try {
    const catRes = await fetchWithTimeout2(
      "https://hadeethenc.com/api/v1/categories/list/?language=ar",
      {},
      6e3
    );
    if (!catRes.ok) return [];
    const cats = await catRes.json();
    const selectedCats = cats.filter((c) => Number(c.hadeeths_count || 0) >= 15).slice(0, 16);
    const lists = await Promise.all(
      selectedCats.map(async (cat) => {
        try {
          const r = await fetchWithTimeout2(
            `https://hadeethenc.com/api/v1/hadeeths/list/?language=ar&category_id=${encodeURIComponent(
              cat.id
            )}&page=1&per_page=100`,
            {},
            6500
          );
          if (!r.ok) return [];
          const json = await r.json();
          return (json.data || []).map((entry) => ({
            id: `henc-${entry.id}`,
            bookId: "hadeethenc",
            bookName: "\u0645\u0648\u0633\u0648\u0639\u0629 \u0627\u0644\u062D\u062F\u064A\u062B \u0627\u0644\u0646\u0628\u0648\u064A",
            number: String(entry.id),
            title: entry.title,
            text: entry.title,
            narrator: `\u062A\u0635\u0646\u064A\u0641: ${cat.title}`,
            grade: "\u0645\u0648\u0633\u0648\u0639\u0629 \u0627\u0644\u062D\u062F\u064A\u062B \u0627\u0644\u0645\u0639\u062A\u0645\u062F\u0629",
            topics: [cat.title]
          }));
        } catch {
          return [];
        }
      })
    );
    const dedup = /* @__PURE__ */ new Map();
    for (const entry of lists.flat()) {
      if (!dedup.has(entry.id)) dedup.set(entry.id, entry);
    }
    const items = Array.from(dedup.values());
    if (items.length > 0) {
      hadeethEncCache = { timestamp: Date.now(), items };
      await fs2.promises.writeFile(cacheFile, JSON.stringify(items), "utf8").catch(() => {
      });
    }
    return items;
  } catch {
    return [];
  }
}
async function fetchHadeethEncDetail(id) {
  try {
    const r = await fetchWithTimeout2(
      `https://hadeethenc.com/api/v1/hadeeths/one/?language=ar&id=${encodeURIComponent(id)}`,
      {},
      5e3
    );
    if (!r.ok) return null;
    const json = await r.json();
    return json.hadeeth?.trim() || null;
  } catch {
    return null;
  }
}
async function streamProxyWithRange(req, res, safeUrl, fallbackContentType, timeoutMs) {
  const headers = {};
  if (typeof req.headers.range === "string") {
    headers["Range"] = req.headers.range;
  }
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);
  req.on("close", () => {
    clearTimeout(timeoutId);
    controller.abort();
  });
  try {
    const upstream = await fetch(safeUrl.toString(), {
      headers,
      signal: controller.signal
    });
    clearTimeout(timeoutId);
    if (!upstream.ok && upstream.status !== 206) {
      res.status(upstream.status).end();
      return;
    }
    res.status(upstream.status);
    const passHeaders = [
      "content-type",
      "content-length",
      "content-range",
      "accept-ranges",
      "etag",
      "last-modified"
    ];
    for (const h of passHeaders) {
      const val = upstream.headers.get(h);
      if (val) res.setHeader(h, val);
    }
    if (!upstream.headers.get("content-type")) {
      res.setHeader("Content-Type", fallbackContentType);
    }
    if (!upstream.headers.get("accept-ranges")) {
      res.setHeader("Accept-Ranges", "bytes");
    }
    res.setHeader("Cache-Control", "public, max-age=86400");
    if (upstream.body) {
      const nodeStream = Readable.fromWeb(upstream.body);
      nodeStream.on("error", () => {
        if (!res.headersSent) res.status(502).end();
        else res.end();
      });
      nodeStream.pipe(res);
    } else {
      res.end();
    }
  } catch {
    clearTimeout(timeoutId);
    if (!res.headersSent) {
      res.status(502).json({ error: "\u062A\u0639\u0630\u0631 \u062C\u0644\u0628 \u0627\u0644\u0645\u0644\u0641 \u0627\u0644\u062E\u0627\u0631\u062C\u064A" });
    } else {
      res.end();
    }
  }
}
async function startServer() {
  const app = express();
  app.use(express.json({ limit: "512kb" }));
  app.get("/api/health", (_req, res) => {
    res.json({
      ok: true,
      timestamp: Date.now(),
      pixabayConfigured: Boolean(process.env.PIXABAY_API_KEY),
      pixabayPoolCount: pixabayMasterPool?.items.length || 0,
      ttsConfigured: true,
      ttsEngine: "edge-tts-free"
    });
  });
  app.post("/api/account/signup", async (req, res) => {
    const username = String(req.body?.username || "").trim();
    const password = String(req.body?.password || "");
    if (username.length < 2 || password.length < 4) {
      res.status(400).json({ error: "short" });
      return;
    }
    const accounts = await readAccounts();
    if (accounts.some((a) => a.username.toLowerCase() === username.toLowerCase())) {
      res.status(409).json({ error: "exists" });
      return;
    }
    const salt = crypto2.randomBytes(12).toString("hex");
    accounts.push({
      username,
      salt,
      hash: hashAccountPassword(password, salt),
      createdAt: (/* @__PURE__ */ new Date()).toISOString()
    });
    await writeAccounts(accounts);
    res.json({ ok: true, username });
  });
  app.post("/api/account/login", async (req, res) => {
    const username = String(req.body?.username || "").trim();
    const password = String(req.body?.password || "");
    if (username.length < 2 || password.length < 4) {
      res.status(400).json({ error: "short" });
      return;
    }
    const accounts = await readAccounts();
    const account = accounts.find(
      (a) => a.username.toLowerCase() === username.toLowerCase()
    );
    if (!account || account.hash !== hashAccountPassword(password, account.salt)) {
      res.status(401).json({ error: "wrong" });
      return;
    }
    res.json({ ok: true, username: account.username });
  });
  app.get("/api/quran/surahs", async (_req, res) => {
    res.json({ surahs: SURAHS_CATALOG });
  });
  app.get("/api/quran/verses", async (req, res) => {
    const surahParam = Number(req.query.surah || 1);
    if (!Number.isInteger(surahParam) || surahParam < 1 || surahParam > 114) {
      res.status(400).json({ error: "\u0631\u0642\u0645 \u0627\u0644\u0633\u0648\u0631\u0629 \u063A\u064A\u0631 \u0635\u0627\u0644\u062D" });
      return;
    }
    const reciterId = String(req.query.reciter || "luhaidan");
    const includeTranslation = req.query.translation !== "false";
    const translationLang = sanitizeTranslationLang(req.query.translationLang);
    const loaded = await loadFullSurahVerses(surahParam, reciterId, includeTranslation, translationLang);
    const surahMeta = loaded.surah;
    const rawFrom = Number(req.query.from);
    const rawTo = Number(req.query.to);
    const fromAyah = Math.max(
      1,
      Math.min(surahMeta.numberOfAyahs, Number.isFinite(rawFrom) ? Math.floor(rawFrom) : 1)
    );
    const toAyah = Math.max(
      fromAyah,
      Math.min(surahMeta.numberOfAyahs, Number.isFinite(rawTo) ? Math.floor(rawTo) : surahMeta.numberOfAyahs)
    );
    const verses = sliceAndCalibrateVerses(loaded.verses, fromAyah, toAyah);
    const totalDurationMs = verses.length > 0 ? verses[verses.length - 1].endMs : 0;
    res.json({
      surah: surahMeta,
      reciter: loaded.reciter,
      verses,
      surahAudioUrl: loaded.surahAudioUrl,
      totalDurationMs,
      exactTiming: verses.some((v) => v.surahStartMs !== void 0 && v.surahEndMs !== void 0)
    });
  });
  app.get("/api/quran/full", async (req, res) => {
    const reciterId = String(req.query.reciter || "luhaidan");
    const translationLang = sanitizeTranslationLang(req.query.translationLang);
    try {
      const data = await loadFullMushafVerses(reciterId, translationLang);
      res.setHeader("Cache-Control", "no-store");
      res.json(data);
    } catch {
      res.status(502).json({ error: "\u062A\u0639\u0630\u0631 \u062A\u062D\u0645\u064A\u0644 \u0627\u0644\u0645\u0635\u062D\u0641 \u0643\u0627\u0645\u0644\u0627\u064B \u062D\u0627\u0644\u064A\u0627\u064B" });
    }
  });
  app.get("/api/hadith/stats", (_req, res) => {
    const bookCounts = {};
    let totalApprox = 0;
    for (const [key, meta] of Object.entries(HADITH_BOOK_SOURCES)) {
      const cached = hadithMemoryCache.get(key);
      const count = cached ? cached.length : meta.approxCount;
      totalApprox += count;
      bookCounts[key] = { label: meta.label, count, loaded: Boolean(cached) };
    }
    for (const [key, meta] of Object.entries(EXTRA_SUNNAH_BOOK_SOURCES)) {
      const cached = hadithMemoryCache.get(key);
      const count = cached ? cached.length : meta.approxCount;
      totalApprox += count;
      bookCounts[key] = { label: meta.label, count, loaded: Boolean(cached) };
    }
    res.json({ totalApprox, bookCounts });
  });
  app.get("/api/hadith/search", async (req, res) => {
    const book = String(req.query.book || "all").trim();
    const rawQ = String(req.query.q || "").trim();
    const normQ = rawQ === "\u0627\u0644\u0643\u0644" ? "" : normalizeArabic(rawQ);
    const page = Math.max(1, Number(req.query.page || 1));
    const limit = Math.max(1, Math.min(100, Number(req.query.limit || 30)));
    const randomMode = req.query.random === "true";
    let pool = [];
    try {
      if (book in HADITH_BOOK_SOURCES) {
        pool = await loadFawazHadithBook(book);
      } else if (book in EXTRA_SUNNAH_BOOK_SOURCES) {
        pool = await loadExtraSunnahBook(book);
      } else if (book === "hadeethenc") {
        const henc = await loadHadeethEncSample();
        pool = henc.length > 0 ? henc : CURATED_HADITHS;
      } else {
        const [fawazArrays, extraArrays] = await Promise.all([
          Promise.all(
            ALL_HADITH_BOOK_KEYS.map((b) => loadFawazHadithBook(b).catch(() => []))
          ),
          Promise.all(
            ALL_EXTRA_SUNNAH_BOOK_KEYS.map(
              (b) => loadExtraSunnahBook(b).catch(() => [])
            )
          )
        ]);
        const combined = [...fawazArrays.flat(), ...extraArrays.flat()];
        pool = normQ || randomMode ? combined : [...CURATED_HADITHS, ...combined];
      }
    } catch {
      pool = CURATED_HADITHS;
    }
    if (pool.length === 0) {
      pool = CURATED_HADITHS;
    }
    let filtered = pool;
    if (normQ) {
      const terms = normQ.split(" ").filter((t) => t.length >= 2);
      filtered = pool.filter((item) => {
        const hay = normalizeArabic(`${item.title} ${item.text} ${item.narrator} ${item.topics.join(" ")}`);
        if (terms.length <= 1) return hay.includes(normQ);
        return terms.every((term) => hay.includes(term));
      });
    }
    if (randomMode && filtered.length > limit) {
      const picked = [];
      const seen = /* @__PURE__ */ new Set();
      while (picked.length < limit && seen.size < filtered.length) {
        const idx = Math.floor(Math.random() * filtered.length);
        if (!seen.has(idx)) {
          seen.add(idx);
          picked.push(filtered[idx]);
        }
      }
      filtered = picked;
    }
    const total = filtered.length;
    const totalPages = Math.max(1, Math.ceil(total / limit));
    const safePage = Math.min(page, totalPages);
    const startIdx = (safePage - 1) * limit;
    const slice = randomMode ? filtered : filtered.slice(startIdx, startIdx + limit);
    const hydratedSlice = await Promise.all(
      slice.map(async (item) => {
        if (item.bookId === "hadeethenc" && item.text === item.title) {
          const fullText = await fetchHadeethEncDetail(item.number);
          if (fullText) {
            return { ...item, text: fullText };
          }
        }
        return item;
      })
    );
    const libraryTotal = ALL_HADITH_BOOK_KEYS.reduce(
      (acc, k) => acc + (hadithMemoryCache.get(k)?.length || HADITH_BOOK_SOURCES[k].approxCount),
      0
    ) + ALL_EXTRA_SUNNAH_BOOK_KEYS.reduce(
      (acc, k) => acc + (hadithMemoryCache.get(k)?.length || EXTRA_SUNNAH_BOOK_SOURCES[k].approxCount),
      0
    );
    res.json({
      hadiths: hydratedSlice,
      total,
      page: safePage,
      totalPages,
      hasMore: safePage < totalPages,
      libraryTotal
    });
  });
  app.get("/api/media/search", async (req, res) => {
    const rawQ = String(req.query.q || "").trim();
    const category = String(req.query.category || "all").trim();
    const typeFilter = String(req.query.type || "all").trim();
    const page = Math.max(1, Number(req.query.page || 1));
    const randomMode = req.query.random === "true";
    const limit = Math.max(1, Math.min(5e3, Number(req.query.limit || (randomMode ? 20 : 5e3))));
    const categoryToPixabayQuery = {
      \u0637\u0628\u064A\u0639\u0629: "nature",
      \u0645\u0637\u0631: "rain",
      \u0628\u062D\u0631: "ocean",
      \u0633\u0645\u0627\u0621: "sky",
      \u0644\u064A\u0644: "night",
      \u063A\u064A\u0648\u0645: "clouds",
      \u0634\u0644\u0627\u0644: "waterfall",
      \u0634\u0644\u0627\u0644\u0627\u062A: "waterfall",
      \u063A\u0627\u0628\u0627\u062A: "forest",
      \u062C\u0628\u0627\u0644: "mountains",
      \u0635\u062D\u0631\u0627\u0621: "desert"
    };
    const masterPool = await loadPixabayMasterPool();
    const normalizedQ = rawQ.toLowerCase();
    const isGenericQuery = !normalizedQ || normalizedQ === "all" || normalizedQ === "nature" || normalizedQ === "calm nature" || normalizedQ === "calm nature landscape";
    const builtinSafeList = BUILTIN_MEDIA_ASSETS.filter((asset) => {
      const catOk = category === "all" || asset.category === category;
      const typeOk = typeFilter === "all" || asset.type === typeFilter;
      return catOk && typeOk;
    });
    if (isBlockedMediaQuery(rawQ)) {
      res.json({
        assets: builtinSafeList.length > 0 ? builtinSafeList : BUILTIN_MEDIA_ASSETS,
        totalHits: builtinSafeList.length,
        poolTotal: builtinSafeList.length,
        page: 1,
        totalPages: 1,
        hasMore: false,
        blockedQuery: true
      });
      return;
    }
    let pool = masterPool;
    if (!isGenericQuery) {
      const mappedTerm = (categoryToPixabayQuery[rawQ] || rawQ).toLowerCase();
      const terms = mappedTerm.split(/\s+/).filter((t) => t.length >= 2);
      const localMatches = masterPool.filter((item) => {
        const hay = `${item.title} ${item.category}`.toLowerCase();
        return terms.some((t) => hay.includes(t));
      });
      const pixabayKey = (process.env.PIXABAY_API_KEY || "").trim();
      if (localMatches.length < 18 && pixabayKey && page === 1 && !randomMode) {
        const liveMatches = await fetchPixabayBatch(
          pixabayKey,
          mappedTerm,
          category === "all" ? "nature" : category,
          1,
          100
        );
        const dedup = /* @__PURE__ */ new Map();
        for (const item of [...liveMatches, ...localMatches]) {
          if (!dedup.has(item.id)) dedup.set(item.id, item);
        }
        pool = Array.from(dedup.values());
      } else {
        pool = localMatches;
      }
    } else if (category !== "all") {
      pool = masterPool.filter((item) => item.category === category);
    }
    pool = pool.filter(isHalalPoolAsset);
    if (typeFilter === "video" || typeFilter === "image") {
      pool = pool.filter((item) => item.type === typeFilter);
    }
    if (randomMode && pool.length > limit) {
      const shuffled = [...pool];
      for (let i = shuffled.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
      }
      const picked = shuffled.slice(0, limit);
      res.json({
        assets: picked,
        totalHits: pool.length,
        poolTotal: masterPool.length + BUILTIN_MEDIA_ASSETS.length,
        page: 1,
        totalPages: Math.max(1, Math.ceil(pool.length / limit)),
        hasMore: false
      });
      return;
    }
    const totalHits = pool.length;
    const totalPages = Math.max(1, Math.ceil(totalHits / limit));
    const safePage = Math.min(page, totalPages);
    const startIdx = (safePage - 1) * limit;
    const pageItems = pool.slice(startIdx, startIdx + limit);
    const builtinFiltered = safePage === 1 && isGenericQuery ? builtinSafeList : [];
    const assets = [...pageItems, ...builtinFiltered];
    const hasMore = safePage < totalPages;
    res.json({
      assets: assets.length > 0 ? assets : safePage === 1 ? BUILTIN_MEDIA_ASSETS : [],
      totalHits: totalHits + (isGenericQuery ? BUILTIN_MEDIA_ASSETS.length : 0),
      poolTotal: masterPool.length + BUILTIN_MEDIA_ASSETS.length,
      page: safePage,
      totalPages,
      hasMore
    });
  });
  app.post("/api/tts/male", async (req, res) => {
    const rawText = String(req.body?.text || "").trim();
    const cleanedText = cleanTextForTts(rawText);
    const voiceInput = String(req.body?.voice || "ar-SA-HamedNeural");
    const speed = String(req.body?.speed || "medium");
    if (!cleanedText || cleanedText.length > 3500) {
      res.status(400).json({ error: "\u0646\u0635 \u0627\u0644\u062D\u062F\u064A\u062B \u0641\u0627\u0631\u063A \u0623\u0648 \u0637\u0648\u064A\u0644 \u062C\u062F\u0627\u064B" });
      return;
    }
    const mappedVoice = mapEdgeMaleVoice(voiceInput);
    const baseRate = speed === "slow" ? "-8%" : speed === "fast" ? "+12%" : "-2%";
    const voiceRateOffset = EDGE_VOICE_RATE[mappedVoice] || 0;
    const rate = voiceRateOffset ? `${parseInt(baseRate) + voiceRateOffset}%` : baseRate;
    const pitch = EDGE_VOICE_PITCH[mappedVoice] || "0Hz";
    await fs2.promises.mkdir(TTS_CACHE_DIR, { recursive: true });
    const cacheHash = crypto2.createHash("md5").update(`edge_v3:${mappedVoice}:${rate}:${pitch}:${cleanedText}`).digest("hex");
    const cachedFile = path3.join(TTS_CACHE_DIR, `${cacheHash}.mp3`);
    if (fs2.existsSync(cachedFile) && fs2.statSync(cachedFile).size > 1e3) {
      res.setHeader("Content-Type", "audio/mpeg");
      res.setHeader("X-TTS-Engine", "edge-tts-free-cache");
      res.setHeader("X-TTS-Voice", mappedVoice);
      res.setHeader("Cache-Control", "public, max-age=604800");
      fs2.createReadStream(cachedFile).pipe(res);
      return;
    }
    try {
      const mp3Buffer = await synthesizeEdgeTtsFree(cleanedText, mappedVoice, rate, pitch);
      await fs2.promises.writeFile(cachedFile, mp3Buffer).catch(() => {
      });
      res.setHeader("Content-Type", "audio/mpeg");
      res.setHeader("X-TTS-Engine", "edge-tts-free");
      res.setHeader("X-TTS-Voice", mappedVoice);
      res.setHeader("Cache-Control", "public, max-age=604800");
      res.send(mp3Buffer);
      return;
    } catch (edgeErr) {
      console.warn(`EdgeTTS failed for ${mappedVoice}, trying free backup:`, edgeErr);
    }
    try {
      const backupHash = crypto2.createHash("md5").update(`google_backup_v1:${cleanedText}`).digest("hex");
      const backupFile = path3.join(TTS_CACHE_DIR, `backup_${backupHash}.mp3`);
      let backupBuf = null;
      if (fs2.existsSync(backupFile) && fs2.statSync(backupFile).size > 800) {
        backupBuf = await fs2.promises.readFile(backupFile);
      } else {
        backupBuf = await synthesizeGoogleFreeFallback(cleanedText);
        if (backupBuf && backupBuf.length > 800) {
          await fs2.promises.writeFile(backupFile, backupBuf).catch(() => {
          });
        }
      }
      if (backupBuf && backupBuf.length > 800) {
        res.setHeader("Content-Type", "audio/mpeg");
        res.setHeader("X-TTS-Engine", "free-ar-tts-backup");
        res.setHeader("X-TTS-Voice", mappedVoice);
        res.setHeader("Cache-Control", "public, max-age=86400");
        res.send(backupBuf);
        return;
      }
    } catch (backupErr) {
      console.warn("Free Arabic TTS backup failed:", backupErr);
    }
    res.status(503).json({
      error: "\u062A\u0639\u0630\u0631 \u062A\u0648\u0644\u064A\u062F \u0627\u0644\u0635\u0648\u062A \u062D\u0627\u0644\u064A\u0627\u064B\u060C \u064A\u0631\u062C\u0649 \u0627\u0644\u0645\u062D\u0627\u0648\u0644\u0629 \u0645\u0631\u0629 \u0623\u062E\u0631\u0649 \u0628\u0639\u062F \u0644\u062D\u0638\u0627\u062A.",
      fallback: "webspeech",
      voice: mappedVoice
    });
  });
  app.get("/api/export/capabilities", async (_req, res) => {
    const caps = await getQuranExportCapabilities();
    res.json(caps);
  });
  app.post("/api/export/quran", async (req, res) => {
    try {
      const job = await startQuranExportJob(req.body, {
        projectRoot: process.cwd(),
        workRoot: path3.join(APP_TMP_ROOT, "mishkat_exports")
      });
      res.status(202).json(job);
    } catch (err) {
      const status = err instanceof ExportRequestError && err.code === "NATIVE_UNAVAILABLE" ? 503 : 400;
      res.status(status).json({ error: err instanceof Error ? err.message : "\u0637\u0644\u0628 \u062A\u0635\u062F\u064A\u0631 \u063A\u064A\u0631 \u0635\u0627\u0644\u062D" });
    }
  });
  app.get("/api/export/quran/:id", (req, res) => {
    const job = getQuranExportJob(String(req.params.id || ""));
    if (!job) {
      res.status(404).json({ error: "\u0645\u0647\u0645\u0629 \u0627\u0644\u062A\u0635\u062F\u064A\u0631 \u063A\u064A\u0631 \u0645\u0648\u062C\u0648\u062F\u0629 \u0623\u0648 \u0627\u0646\u062A\u0647\u062A \u0635\u0644\u0627\u062D\u064A\u062A\u0647\u0627" });
      return;
    }
    res.setHeader("Cache-Control", "no-store");
    res.json(job);
  });
  app.get("/api/export/quran/:id/file/:index", (req, res) => {
    const id = String(req.params.id || "");
    const index = Number(req.params.index);
    const file = getQuranExportFile(id, index);
    if (!file) {
      res.status(404).json({ error: "\u0627\u0644\u0645\u0644\u0641 \u063A\u064A\u0631 \u062C\u0627\u0647\u0632 \u0623\u0648 \u0627\u0646\u062A\u0647\u062A \u0635\u0644\u0627\u062D\u064A\u062A\u0647" });
      return;
    }
    const asciiFallback = `export-${String(index + 1).padStart(2, "0")}.mp4`;
    const encoded = encodeURIComponent(file.info.filename);
    res.setHeader("Content-Type", "video/mp4");
    res.setHeader(
      "Content-Disposition",
      `attachment; filename="${asciiFallback}"; filename*=UTF-8''${encoded}`
    );
    res.setHeader("Cache-Control", "no-store");
    res.sendFile(file.filePath, (err) => {
      if (err && !res.headersSent) res.status(404).end();
    });
  });
  app.delete("/api/export/quran/:id", (req, res) => {
    const cancelled = cancelQuranExportJob(String(req.params.id || ""));
    res.json({ ok: cancelled });
  });
  app.post("/api/export/remote", async (req, res) => {
    if (!isRemoteRenderConfigured()) {
      res.status(503).json({ error: "\u0645\u062D\u0631\u0643 \u0627\u0644\u062A\u0635\u062F\u064A\u0631 \u0627\u0644\u0633\u062D\u0627\u0628\u064A \u063A\u064A\u0631 \u0645\u0647\u064A\u0623 \u0639\u0644\u0649 \u0647\u0630\u0627 \u0627\u0644\u062E\u0627\u062F\u0645." });
      return;
    }
    let request;
    try {
      request = buildQuranExportRequest(req.body);
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : "\u0637\u0644\u0628 \u062A\u0635\u062F\u064A\u0631 \u063A\u064A\u0631 \u0635\u0627\u0644\u062D" });
      return;
    }
    const jobId = crypto2.randomBytes(8).toString("hex");
    try {
      await dispatchRemoteRender(request, jobId);
    } catch (err) {
      console.error("[remote-export] dispatch failed:", err);
      res.status(502).json({ error: "\u062A\u0639\u0630\u0631 \u062A\u0634\u063A\u064A\u0644 \u0645\u0647\u0645\u0629 \u0627\u0644\u062A\u0635\u062F\u064A\u0631 \u0627\u0644\u0633\u062D\u0627\u0628\u064A\u0629. \u062A\u062D\u0642\u0642 \u0645\u0646 \u0625\u0639\u062F\u0627\u062F\u0627\u062A GitHub \u062B\u0645 \u0623\u0639\u062F \u0627\u0644\u0645\u062D\u0627\u0648\u0644\u0629." });
      return;
    }
    res.status(202).json({
      id: jobId,
      status: "preparing",
      percent: 2,
      message: "\u062C\u0627\u0631\u064A \u0625\u0646\u0634\u0627\u0621 \u0645\u0647\u0645\u0629 \u0627\u0644\u062A\u0635\u062F\u064A\u0631 \u0627\u0644\u0633\u062D\u0627\u0628\u064A\u0629...",
      etaSeconds: null,
      totalParts: 0,
      currentPart: 0,
      totalFiles: 0,
      completedFiles: [],
      startedAt: Date.now()
    });
  });
  app.get("/api/export/remote/:id", async (req, res) => {
    try {
      const status = await getRemoteRenderStatus(String(req.params.id || ""));
      res.setHeader("Cache-Control", "no-store");
      res.json(status);
    } catch (err) {
      console.error("[remote-export] status failed:", err);
      res.status(502).json({ error: "\u062A\u0639\u0630\u0631 \u0642\u0631\u0627\u0621\u0629 \u062D\u0627\u0644\u0629 \u0645\u0647\u0645\u0629 \u0627\u0644\u062A\u0635\u062F\u064A\u0631 \u0627\u0644\u0633\u062D\u0627\u0628\u064A\u0629." });
    }
  });
  app.delete("/api/export/remote/:id", async (req, res) => {
    try {
      const ok = await cancelRemoteRender(String(req.params.id || ""));
      res.json({ ok });
    } catch {
      res.json({ ok: false });
    }
  });
  app.get("/api/proxy/audio", async (req, res) => {
    const rawUrl = String(req.query.url || "");
    const safeUrl = isSafeExternalUrl(rawUrl, ALLOWED_AUDIO_HOSTS);
    if (!safeUrl) {
      res.status(400).json({ error: "\u0631\u0627\u0628\u0637 \u0627\u0644\u0635\u0648\u062A \u063A\u064A\u0631 \u0645\u0635\u0631\u062D \u0628\u0647" });
      return;
    }
    await streamProxyWithRange(req, res, safeUrl, "audio/mpeg", 12e4);
  });
  app.get("/api/proxy/media", async (req, res) => {
    const rawUrl = String(req.query.url || "");
    const safeUrl = isSafeExternalUrl(rawUrl, ALLOWED_MEDIA_HOSTS);
    if (!safeUrl) {
      res.status(400).json({ error: "\u0631\u0627\u0628\u0637 \u0627\u0644\u062E\u0644\u0641\u064A\u0629 \u063A\u064A\u0631 \u0645\u0635\u0631\u062D \u0628\u0647" });
      return;
    }
    await streamProxyWithRange(req, res, safeUrl, "application/octet-stream", 2e4);
  });
  if (process.env.VERCEL) return app;
  const httpServer = http.createServer(app);
  if (process.env.NODE_ENV !== "production") {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        // Attach Vite's HMR WebSocket to this HTTP server so the browser connects on the
        // same origin/port. The default helper port (24678) is not exposed by the preview
        // proxy, which made @vite/client fail with "WebSocket closed without opened".
        ws: { server: httpServer }
      },
      appType: "spa"
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path3.resolve(__dirname, "dist");
    app.use(express.static(distPath));
    app.get("*", (_req, res) => {
      res.sendFile(path3.join(distPath, "index.html"));
    });
  }
  const PORT = Number(process.env.PORT || 3e3);
  httpServer.listen(PORT, "0.0.0.0", () => {
    console.log(`\u0635\u0627\u0646\u0639 \u0627\u0644\u0641\u064A\u062F\u064A\u0648\u0647\u0627\u062A \u0627\u0644\u0625\u0633\u0644\u0627\u0645\u064A\u0629 server listening on http://0.0.0.0:${PORT}`);
  });
  if (process.env.NODE_ENV !== "production" && (process.env.PIXABAY_API_KEY || "").trim()) {
    void loadPixabayMasterPool().catch(() => {
    });
  }
  return app;
}
var appReady = startServer();
async function handler(req, res) {
  (await appReady)(req, res);
}
export {
  handler as default
};
