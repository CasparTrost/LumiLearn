/** English number words: numberName(24) = 'twenty-four' (0–49) */
export const NUMBERS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen',
  'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen', 'twenty']
const TENS = { 2: 'twenty', 3: 'thirty', 4: 'forty' }
export const numberName = n => NUMBERS[n] ?? (n % 10 ? `${TENS[Math.floor(n / 10)]}-${NUMBERS[n % 10]}` : TENS[n / 10])
