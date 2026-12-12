export const getPricePerFoot = (mbfPrice: number | string): number => {
    const rawPrice = typeof mbfPrice === 'string' ? parseFloat(mbfPrice) : mbfPrice;
    if (isNaN(rawPrice)) return 0;
    
    // An MBF is 1,000 Board Feet. A $1,500/MBF price means $1.50 per Board Foot.
    return rawPrice / 1000;
};
