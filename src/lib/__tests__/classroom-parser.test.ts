import test from "node:test";
import assert from "node:assert/strict";
import { extractClassroomLocation } from "../classroom-parser";

test("extractClassroomLocation matches classroom by name only", () => {
  assert.equal(
    extractClassroomLocation("Tilaisuus pidetään luokassa Agora klo 10."),
    "Agora 3.028"
  );
});

test("extractClassroomLocation matches classroom by room number only", () => {
  assert.equal(
    extractClassroomLocation("Kokoontuminen tilassa 3.028."),
    "Agora 3.028"
  );
});

test("extractClassroomLocation treats matching name and number as one classroom", () => {
  assert.equal(
    extractClassroomLocation("Tunnit pidetään luokassa Agora 3.028."),
    "Agora 3.028"
  );
});

test("extractClassroomLocation appends (+<remaining> muuta) when multiple classrooms appear", () => {
  assert.equal(
    extractClassroomLocation("Ryhmät jakautuvat tiloihin Delta 3.046 ja Agora."),
    "Delta 3.046 (+1 muuta)"
  );
  assert.equal(
    extractClassroomLocation("Tilat: Agora, Alfa, Beeta, Gamma"),
    "Agora 3.028 (+3 muuta)"
  );
});

test("extractClassroomLocation is case-insensitive and respects word boundaries", () => {
  assert.equal(
    extractClassroomLocation("Piirustus ja opiskelija eivät ole luokkia."),
    null
  );
  assert.equal(
    extractClassroomLocation("koe luokassa pii"),
    "Pii 3.049"
  );
});

test("extractClassroomLocation handles special characters and multi-word names", () => {
  assert.equal(
    extractClassroomLocation("Ruotsin tunti tilassa Blå tornet."),
    "Blå tornet 3.003"
  );
  assert.equal(
    extractClassroomLocation("Espanjan ryhmä: Ibérico"),
    "Ibérico 3.009"
  );
  assert.equal(
    extractClassroomLocation("Tapaaminen Kaarna-sali."),
    "Kaarna-sali 1.163"
  );
  assert.equal(
    extractClassroomLocation("Esitys: Tekla Hultin ja Olaus Magnus"),
    "Tekla Hultin 2.037 (+1 muuta)"
  );
});

test("extractClassroomLocation returns null for empty or non-matching descriptions", () => {
  assert.equal(extractClassroomLocation(null), null);
  assert.equal(extractClassroomLocation(undefined), null);
  assert.equal(extractClassroomLocation(""), null);
  assert.equal(extractClassroomLocation("Ei luokkatietoa tässä."), null);
});
