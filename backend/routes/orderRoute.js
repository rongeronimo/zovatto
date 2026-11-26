import express from 'express'
import { placeOrder, placeOrderStripe, verifyStripe, placeOrderPaypal, verifyPaypal, allOrders, userOrders, updateStatus } from '../controllers/orderController.js'
import adminAuth from '../middleware/adminauth.js'
import authUser from '../middleware/auth.js'

const orderRouter = express.Router()

// Admin only
orderRouter.post('/list', adminAuth, allOrders)
orderRouter.post('/status', adminAuth, updateStatus)

// Payment
orderRouter.post('/place', authUser, placeOrder)
orderRouter.post('/stripe', authUser, placeOrderStripe)
orderRouter.post('/paypal', authUser, placeOrderPaypal)

// User
orderRouter.post('/userorders', authUser, userOrders)

// Payment Verification
orderRouter.post('/verifyStripe', authUser, verifyStripe)
orderRouter.post('/verifyPaypal', authUser, verifyPaypal)

export default orderRouter