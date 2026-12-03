import { useContext, useMemo } from "react";
import { ShopContext } from "../context/ShopContext"
import Title from "./Title";
import ProductItem from "./ProductItem";

// Turns a string (the product id) into a number to seed the shuffle
const hashString = (str) => {
    let h = 2166136261;
    for (let i = 0; i < str.length; i++) {
        h ^= str.charCodeAt(i);
        h = Math.imul(h, 16777619);
    }
    return h >>> 0;
};

// Small seeded random number generator (mulberry32)
const seededRandom = (seed) => {
    let a = seed;
    return () => {
        a = (a + 0x6d2b79f5) | 0;
        let t = Math.imul(a ^ (a >>> 15), 1 | a);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
};

// Fisher-Yates shuffle that gives the same result for the same seed
const shuffleWithSeed = (list, seed) => {
    const random = seededRandom(seed);
    const result = [...list];
    for (let i = result.length - 1; i > 0; i--) {
        const j = Math.floor(random() * (i + 1));
        [result[i], result[j]] = [result[j], result[i]];
    }
    return result;
};

const RelatedProducts = ({ productId, category, subCategory }) => {

    const { products } = useContext(ShopContext);

    const related = useMemo(() => {
        const sameType = products.filter((item) =>
            item._id !== productId &&
            item.category === category &&
            item.subCategory === subCategory
        );
        return shuffleWithSeed(sameType, hashString(productId)).slice(0, 5);
    }, [products, productId, category, subCategory]);

    if (related.length === 0) return null;

    return (
        <div className='my-24'>
            <div className='text-center text-3xl py-2'>
                <Title text1={'RELATED'} text2={'PRODUCTS'}/>
            </div>

            <div className='grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4 gap-y-6'>
                {related.map((item) => (
                    <ProductItem key={item._id} id={item._id} name={item.name} price={item.price} image={item.image}/>
                ))}
            </div>
        </div>
    )
}

export default RelatedProducts