import { getPricePerFoot } from './pricing';
import { calculateSurfaceMeasure } from './lumberMath';

export interface Grade {
    id: string;
    name: string;
    price: number;
}

export interface OptimizerResult {
    grade: string;
    targetLength: number; // Keeping for compatibility, defaults to current
    value: number; 
    delta: number; 
    isProfitable: boolean;
    isBase: boolean;
    instruction: string;
    maxCut?: number;
    maxDrop?: number;
}

export type OptimizerMap = Record<string, OptimizerResult>;
export const calculateOptimizedGrades = (
    width: number,
    currentLength: number,
    baseGrade: string,
    activeGrades: Grade[]
): OptimizerMap => {
    const results: OptimizerMap = {};
    
    // 1. Calculate Base Value
    const baseObj = activeGrades.find(g => g.name === baseGrade);
    const mbfPrice = baseObj?.price || 0;
    const basePriceBF = getPricePerFoot(mbfPrice);
    const baseSM = Math.round(calculateSurfaceMeasure(width, currentLength));
    const baseValue = baseSM * basePriceBF;

    activeGrades.forEach(target => {
        const isBase = target.name === baseGrade;
        const targetPriceBF = getPricePerFoot(target.price);
        
        // Impossible to be a profitable upgrade if price is lower/equal
        if (!isBase && targetPriceBF <= basePriceBF) {
            results[target.name] = {
                grade: target.name,
                targetLength: currentLength,
                value: baseSM * targetPriceBF,
                delta: (baseSM * targetPriceBF) - baseValue,
                isProfitable: false,
                isBase: false,
                instruction: 'LOSS'
            };
            return;
        }

        let maxDrop = 0;
        let isProfitable = false;
        let limitValue = 0;

        if (targetPriceBF > basePriceBF) {
            // Find max SM drop that keeps us strictly profitable
            let sm = baseSM;
            while (sm >= 0) {
                const targetValue = targetPriceBF * sm;
                if (targetValue > baseValue) {
                    maxDrop = baseSM - sm;
                    isProfitable = true;
                    limitValue = targetValue;
                } else {
                    break;
                }
                sm--;
            }
        }

        if (isBase) {
            results[target.name] = {
                grade: target.name,
                targetLength: currentLength,
                value: baseValue,
                delta: 0,
                isProfitable: false,
                isBase: true,
                instruction: 'CURRENT',
                maxDrop: 0
            };
        } else if (isProfitable) {
            results[target.name] = {
                grade: target.name,
                targetLength: currentLength, // Not modifying length anymore
                value: limitValue,
                delta: limitValue - baseValue,
                isProfitable: true,
                isBase: false,
                instruction: `MAX DROP: ${maxDrop} SM`,
                maxDrop: maxDrop
            };
        }
    });

    return results;
};
