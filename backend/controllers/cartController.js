import userModel from "../models/userModel.js"


// add products to user cart
const addToCart = async (req,res) => {
    try {
        
        const { userId, itemId, size } = req.body
        
        const userData = await userModel.findById(userId)
        let cartData = await userData.cartData;

        if (cartData[itemId]) {
            if (cartData[itemId][size]) {
                cartData[itemId][size] += 1
            } 
            else {
                cartData[itemId][size] = 1
            }
        } else {
            cartData[itemId] = {}
            cartData[itemId][size] = 1
        }

        await userModel.findByIdAndUpdate(userId, {cartData})
        res.json({ success: true, message: "Added to Cart"})

    } catch (error) {
        console.log(error)
        res.json({ success: false, message: error.message})
    }
}

// update the user cart and delete quantities in db on update 
const updateCart = async (req, res) => {
    try {
        const { userId, itemId, size, quantity } = req.body

        const userData = await userModel.findById(userId)
        if (!userData) {
            return res.json({ success: false, message: "User not found" })
        }

        const cartData = userData.cartData || {}

        if (quantity > 0) {
            if (!cartData[itemId]) cartData[itemId] = {}
            cartData[itemId][size] = quantity
        } else if (cartData[itemId]) {
            delete cartData[itemId][size]
            // remove the product entry too once it has no sizes left
            if (Object.keys(cartData[itemId]).length === 0) {
                delete cartData[itemId]
            }
        }

        await userModel.findByIdAndUpdate(userId, { cartData })
        res.json({ success: true, message: "Cart Updated" })

    } catch (error) {
        console.log(error)
        res.json({ success: false, message: error.message })
    }
}

// get user cart and delete cartData entries leftovers in db
const getUserCart = async (req, res) => {
    try {
        const { userId } = req.body

        const userData = await userModel.findById(userId)
        if (!userData) {
            return res.json({ success: false, message: "User not found" })
        }

        const cartData = userData.cartData || {}
        let changed = false

        for (const itemId in cartData) {
            for (const size in cartData[itemId]) {
                if (!(cartData[itemId][size] > 0)) {
                    delete cartData[itemId][size]
                    changed = true
                }
            }
            if (Object.keys(cartData[itemId]).length === 0) {
                delete cartData[itemId]
                changed = true
            }
        }

        if (changed) {
            await userModel.findByIdAndUpdate(userId, { cartData })
        }

        res.json({ success: true, cartData })
    } catch (error) {
        console.log(error)
        res.json({ success: false, message: error.message })
    }
}

export { addToCart, updateCart, getUserCart}