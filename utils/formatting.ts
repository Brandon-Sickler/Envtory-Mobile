// Utility for converting decimal inches to fraction strings
export const decimalToFraction = (decimal: number): string => {
    const whole = Math.floor(decimal);
    const remainder = decimal - whole;
    const precision = 16;
    
    if (remainder === 0) return `${whole}"`;

    const gcd = (a: number, b: number): number => {
        return b ? gcd(b, a % b) : a;
    };

    const numerator = Math.round(remainder * precision);
    const divisor = gcd(numerator, precision);

    const reducedNum = numerator / divisor;
    const reducedDenom = precision / divisor;

    if (reducedNum === 0) return `${whole}"`;
    if (reducedNum === reducedDenom) return `${whole + 1}"`;

    return `${whole} ${reducedNum}/${reducedDenom}"`;
};
