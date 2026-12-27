import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  HIGHEST_LATITUDE,
  HIGHEST_LONGITUDE,
  HIGHEST_PORT,
  LARGEST_PERCENT,
  LOWEST_UNPRIVILEGED_PORT,
  digitToken,
  lowercaseToken,
  newBlankText,
  newCount,
  newCountCeiling,
  newDigits,
  newEmailAddress,
  newHostname,
  newHour,
  newHttpsAddress,
  newId,
  newLatitude,
  newLongitude,
  newMemberOf,
  newMemberOtherThan,
  newMiddlePageOf,
  newMilliseconds,
  newMinuteOrSecond,
  newNonNegativeBelow,
  newNonPositiveInteger,
  newPagesWithAMiddleBelow,
  newPercent,
  newPort,
  newPositiveBelow,
  newSeveralPagesBelow,
  newSingleDigit,
  newText,
  newTokenOtherThan,
  newTwoDigitDay,
  newTwoDigitMonth,
  newUtcInstant,
  newWesternHemisphereLongitude,
  newYear,
  newZipCode,
  randomIntBetween,
  uppercaseToken,
} from './index';

test('tokens draw only from their alphabet at the asked length', () => {
  const length = newCount();

  assert.match(lowercaseToken(length), new RegExp(`^[a-z]{${length}}$`));
  assert.match(uppercaseToken(length), new RegExp(`^[A-Z]{${length}}$`));
  assert.match(digitToken(length), new RegExp(`^[0-9]{${length}}$`));
});

test('a draw stays inside its half-open range', () => {
  const smallest = newCount();
  const largestExclusive = smallest + newCount();

  const draw = randomIntBetween(smallest, largestExclusive);

  assert.ok(draw >= smallest && draw < largestExclusive, `${draw} escaped [${smallest}, ${largestExclusive})`);
});

test('an empty range is refused rather than drawn from', () => {
  const bound = newCount();

  assert.throws(() => randomIntBetween(bound, bound), RangeError);
});

test('a count ceiling exceeds every count', () => {
  assert.ok(newCountCeiling() > newCount());
});

test('a percent lies on the whole scale', () => {
  const percent = newPercent();

  assert.ok(Number.isInteger(percent) && percent >= 0 && percent <= LARGEST_PERCENT, `${percent} is not a percent`);
});

test('an excluded token is never drawn', () => {
  const excluded = newText();

  assert.notEqual(newTokenOtherThan(excluded), excluded);
});

test('a member comes from the set and avoids the excluded one', () => {
  const values = [newText(), newText(), newText()];
  const excluded = newMemberOf(values);

  assert.ok(values.includes(newMemberOf(values)));
  assert.notEqual(newMemberOtherThan(values, excluded), excluded);
  assert.throws(() => newMemberOf([]), RangeError);
});

test('an email address uses the reserved invalid domain', () => {
  assert.match(newEmailAddress(), /^[a-z]+@[a-z]+\.invalid$/);
});

test('an address is https on the reserved example domain', () => {
  const host = newHostname();

  const address = newHttpsAddress(host);

  assert.ok(address.startsWith(`https://${host}/`), `${address} is not an https address on ${host}`);
  assert.match(newHostname(), /\.example$/);
});

test('an id is a version-four UUID', () => {
  assert.match(newId(), /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
});

test('an instant is UTC and in the past', () => {
  const instant = newUtcInstant();

  assert.match(instant, /Z$/);
  assert.ok(Date.parse(instant) < Date.now());
});

test('a latitude is on the globe and never the equator', () => {
  const latitude = newLatitude();

  assert.ok(latitude !== 0 && Math.abs(latitude) < HIGHEST_LATITUDE, `${latitude} is not a latitude off the equator`);
});

test('a longitude is on the globe and never the prime meridian', () => {
  const longitude = newLongitude();

  assert.ok(longitude !== 0 && Math.abs(longitude) < HIGHEST_LONGITUDE, `${longitude} is not a longitude off the meridian`);
});

test('a western longitude is negative and on the globe', () => {
  const longitude = newWesternHemisphereLongitude();

  assert.ok(longitude < 0 && -longitude < HIGHEST_LONGITUDE, `${longitude} is not in the western hemisphere`);
});

test('the parts of a clock time are written with two digits', () => {
  assert.match(String(newHour()), /^(?:1\d|2[0-3])$/);
  assert.match(String(newMinuteOrSecond()), /^[1-5]\d$/);
});

test('a ZIP code is five digits', () => {
  assert.match(newZipCode(), /^\d{5}$/);
});

test('a port is one an unprivileged process may open', () => {
  const port = newPort();

  assert.ok(port >= LOWEST_UNPRIVILEGED_PORT && port <= HIGHEST_PORT, `${port} is not an unprivileged port`);
});

test('a bounded draw stays under its ceiling', () => {
  const ceiling = newCountCeiling();

  const positive = newPositiveBelow(ceiling);
  const nonNegative = newNonNegativeBelow(ceiling);

  assert.ok(positive > 0 && positive < ceiling, `${positive} escaped (0, ${ceiling})`);
  assert.ok(nonNegative >= 0 && nonNegative < ceiling, `${nonNegative} escaped [0, ${ceiling})`);
});

test('a duration is positive and a non-positive integer is not', () => {
  assert.ok(newMilliseconds() > 0);
  assert.ok(newNonPositiveInteger() <= 0);
});

test('digits hold nothing else and blank text holds only spaces', () => {
  assert.match(newDigits(), /^\d{2,6}$/);
  assert.match(newBlankText(), /^ {1,5}$/);
});

test('several pages have a page after the first', () => {
  const ceiling = newCountCeiling();

  const several = newSeveralPagesBelow(ceiling);

  assert.ok(several - 1 > 0 && several < ceiling, `${several} is not several pages under ${ceiling}`);
});

test('a middle page has a page on each side', () => {
  const pageCount = newPagesWithAMiddleBelow(newCountCeiling());

  const middle = newMiddlePageOf(pageCount);

  assert.ok(middle - 1 > 0 && middle < pageCount, `${middle} is not between the first and last of ${pageCount} pages`);
});

test('the parts of a calendar date exist in every month at the asked width', () => {
  assert.match(String(newYear()), /^20\d{2}$/);
  assert.match(String(newTwoDigitMonth()), /^1[0-2]$/);
  assert.match(String(newTwoDigitDay()), /^(?:1\d|2[0-8])$/);
  assert.match(String(newSingleDigit()), /^[1-9]$/);
});
