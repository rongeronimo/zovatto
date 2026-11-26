import orderModel from "../models/orderModel.js";
import userModel from "../models/userModel.js";
import Stripe from 'stripe';

// Global variables
const currency = 'eur'
const deliveryCharge = 10

// Stripe gateway initialization
const stripe = new Stripe(process.env.STRIPE_SECRET_KEY)


// Place orders cash on delivery (COD)
const placeOrder = async (req,res) => {
    
    try {

        const {userId, items, amount, address} = req.body
        
        const orderData = {
            userId,
            items,
            address,
            amount,
            paymentMethod: "COD",
            payment: false,
            date: Date.now()
        }

        const newOrder = new orderModel(orderData)
        await newOrder.save()

        await userModel.findByIdAndUpdate(userId,{cartData:{}})

        res.json({success: true, message: "Order Placed"})

    } catch (error) {
        console.log(error)
        res.json({success: false, message: error.message})
    }

}

// Place orders Stripe
const placeOrderStripe = async (req,res) => {
    try {
        
        const {userId, items, amount, address} = req.body
        const { origin } = req.headers

        const orderData = {
            userId,
            items,
            address,
            amount,
            paymentMethod: "Stripe",
            payment: false,
            date: Date.now()
        }

        const newOrder = new orderModel(orderData)
        await newOrder.save()

        const line_items = items.map((item)=> ({
            price_data: {
                currency: currency,
                product_data: {
                    name: item.name
                },
                unit_amount: item.price * 100
            },
            quantity: item.quantity
        }))

        line_items.push({
            price_data: {
                currency: currency,
                product_data: {
                    name: 'Delivery Charges'
                },
                unit_amount: deliveryCharge * 100
            },
            quantity: 1
        })

        const session = await stripe.checkout.sessions.create({
            success_url: `${origin}/verify?success=true&orderId=${newOrder._id}`,
            cancel_url: `${origin}/verify?success=false&orderId=${newOrder._id}`,
            line_items,
            mode: 'payment',
        })

        res.json({success:true, session_url:session.url})

    } catch (error) {
        console.log(error)
        res.json({success: false, message: error.message})
    }
}

// Stripe Verification

const verifyStripe = async (req,res) => {
    
    const { orderId, success, userId } = req.body
    
    try {
        if (success === "true") {
            await orderModel.findByIdAndUpdate(orderId, {payment:true});
            await userModel.findByIdAndUpdate(userId, {cartData:{}})
            res.json({success: true});
        } else {
            await orderModel.findByIdAndDelete(orderId)
            res.json({success:false})
        }
    } catch (error) {
        console.log(error)
        res.json({success: false, message: error.message})
    }

}

// PayPal helpers
const paypalCurrency = 'EUR'

const paypalBase = () =>
    process.env.PAYPAL_MODE === 'live'
        ? 'https://api-m.paypal.com'
        : 'https://api-m.sandbox.paypal.com'

const getPaypalToken = async () => {
    const auth = Buffer.from(
        `${process.env.PAYPAL_CLIENT_ID}:${process.env.PAYPAL_CLIENT_SECRET}`
    ).toString('base64')

    const response = await fetch(`${paypalBase()}/v1/oauth2/token`, {
        method: 'POST',
        headers: {
            Authorization: `Basic ${auth}`,
            'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: 'grant_type=client_credentials',
    })
    const data = await response.json()
    if (!response.ok) {
        throw new Error(data.error_description || 'PayPal authentication failed')
    }
    return data.access_token
}

// Place orders PayPal
const placeOrderPaypal = async (req, res) => {
    try {
        const { userId, items, amount, address } = req.body
        const { origin } = req.headers

        const newOrder = new orderModel({
            userId,
            items,
            address,
            amount,
            paymentMethod: 'PayPal',
            payment: false,
            date: Date.now(),
        })
        await newOrder.save()

        const accessToken = await getPaypalToken()

        const response = await fetch(`${paypalBase()}/v2/checkout/orders`, {
            method: 'POST',
            headers: {
                Authorization: `Bearer ${accessToken}`,
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                intent: 'CAPTURE',
                purchase_units: [
                    {
                        reference_id: String(newOrder._id),
                        amount: {
                            currency_code: paypalCurrency,
                            value: Number(amount).toFixed(2),
                        },
                    },
                ],
                payment_source: {
                    paypal: {
                        experience_context: {
                            user_action: 'PAY_NOW',
                            return_url: `${origin}/verify?method=paypal&success=true&orderId=${newOrder._id}`,
                            cancel_url: `${origin}/verify?method=paypal&success=false&orderId=${newOrder._id}`,
                        },
                    },
                },
            }),
        })
        const data = await response.json()

        if (!response.ok) {
            await orderModel.findByIdAndDelete(newOrder._id)
            throw new Error(data.message || 'Could not create PayPal order')
        }

        const approveLink = data.links.find(
            (link) => link.rel === 'payer-action' || link.rel === 'approve'
        )
        if (!approveLink) {
            await orderModel.findByIdAndDelete(newOrder._id)
            throw new Error('PayPal did not return an approval link')
        }

        await orderModel.findByIdAndUpdate(newOrder._id, { paypalOrderId: data.id })

        res.json({ success: true, approve_url: approveLink.href })
    } catch (error) {
        console.log(error)
        res.json({ success: false, message: error.message })
    }
}

// PayPal verification (captures the payment)
const verifyPaypal = async (req, res) => {
    try {
        const { userId, orderId, success, paypalOrderId } = req.body

        const order = await orderModel.findOne({ _id: orderId, userId })
        if (!order) {
            return res.json({ success: false, message: 'Order not found' })
        }

        // Buyer cancelled on PayPal
        if (success !== 'true') {
            if (!order.payment) await orderModel.findByIdAndDelete(orderId)
            return res.json({ success: false })
        }

        // Already captured (e.g. the request ran twice)
        if (order.payment) {
            return res.json({ success: true })
        }

        if (!paypalOrderId || order.paypalOrderId !== paypalOrderId) {
            return res.json({ success: false, message: 'Payment details do not match' })
        }

        const accessToken = await getPaypalToken()
        const response = await fetch(
            `${paypalBase()}/v2/checkout/orders/${paypalOrderId}/capture`,
            {
                method: 'POST',
                headers: {
                    Authorization: `Bearer ${accessToken}`,
                    'Content-Type': 'application/json',
                },
            }
        )
        const data = await response.json()

        if (response.ok && data.status === 'COMPLETED') {
            await orderModel.findByIdAndUpdate(orderId, { payment: true })
            await userModel.findByIdAndUpdate(userId, { cartData: {} })
            return res.json({ success: true })
        }

        res.json({ success: false, message: data.message || 'Payment was not completed' })
    } catch (error) {
        console.log(error)
        res.json({ success: false, message: error.message })
    }
}

// All orders for admin (Showroom)
const allOrders = async (req,res) => {
    try {
        
        const orders = await orderModel.find({})
        res.json({success: true, orders})

    } catch (error) {
        console.log(error)
        res.json({success: false, message:error.message})
    }
}

// User data for frontend
const userOrders = async (req,res) => {
    try {

        const { userId } = req.body

        const orders = await orderModel.find({ userId })
        res.json({success: true, orders})

    } catch (error) {
        console.log(error)
        res.json({success: false, message: error.message})
    }
}

// Update order status from admin (Showroom)
const updateStatus = async (req,res) => {
    try {
        
        const { orderId, status } = req.body
        await orderModel.findByIdAndUpdate(orderId, { status })
        res.json({success:true, message:'Status Updated'})

    } catch (error) {
        console.log(error)
        res.json({success: false, message: error.message})      
    }
}

export { placeOrder, placeOrderStripe, verifyStripe, placeOrderPaypal, verifyPaypal, allOrders, userOrders, updateStatus }