import { describe, test } from "node:test";
import assert from "node:assert/strict";
import {
  DEFAULT_LOCALE,
  isLocale,
  Locale,
  LOCALES,
  localizePath,
  splitLocale,
} from "./translations";

describe("locales", () => {
  test("the site is published in 36 languages, English served bare", () => {
    assert.equal(LOCALES.length, 36);
    assert.equal(DEFAULT_LOCALE, Locale.EN);
  });

  test("a region is not a locale, and ru is one", () => {
    // `/ru/tanks` is the Russian rendering of `/tanks`, which is one of the
    // two reasons Russia cannot be served as a region.
    assert.equal(isLocale("ru"), true);
    for (const value of ["eu", "na", "asia", "cn", "EN", "", undefined])
      assert.equal(isLocale(value), false, String(value));
  });
});

describe("splitLocale", () => {
  test("reads a locale prefix and what is left", () => {
    assert.deepEqual(splitLocale("/fr/eu/players/Straik"), {
      locale: Locale.FR,
      rest: "/eu/players/Straik",
      prefixed: true,
    });
    assert.deepEqual(splitLocale("/en/tanks"), {
      locale: Locale.EN,
      rest: "/tanks",
      prefixed: true,
    });
  });

  test("a bare prefix leaves the root", () => {
    assert.deepEqual(splitLocale("/de"), { locale: Locale.DE, rest: "/", prefixed: true });
  });

  test("a path with no prefix is already in the default locale", () => {
    assert.deepEqual(splitLocale("/eu/players"), {
      locale: Locale.EN,
      rest: "/eu/players",
      prefixed: false,
    });
    assert.deepEqual(splitLocale("/"), { locale: Locale.EN, rest: "/", prefixed: false });
  });
});

describe("localizePath", () => {
  test("prefixes every locale but the default", () => {
    assert.equal(localizePath("/tanks", "fr"), "/fr/tanks");
    assert.equal(localizePath("/", "fr"), "/fr");
    assert.equal(localizePath("/eu/players/Straik", "uk"), "/uk/eu/players/Straik");
  });

  test("serves the default locale bare", () => {
    assert.equal(localizePath("/tanks", "en"), "/tanks");
    assert.equal(localizePath("/", "en"), "/");
  });

  test("replaces a prefix the path already carries", () => {
    assert.equal(localizePath("/fr/tanks", "de"), "/de/tanks");
    assert.equal(localizePath("/fr/tanks", "en"), "/tanks");
  });

  test("reads an unknown locale as the default", () => {
    assert.equal(localizePath("/tanks", "xx"), "/tanks");
    assert.equal(localizePath("/fr/tanks", "xx"), "/tanks");
  });
});
