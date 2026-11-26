import { useContext, useEffect, useRef } from "react";
import { useSearchParams } from "react-router-dom";
import axios from "axios";
import { toast } from "react-toastify";
import { ShopContext } from "../context/ShopContext";

const Verify = () => {
  const { navigate, token, setCartItems, backendUrl } = useContext(ShopContext);
  const [searchParams] = useSearchParams();
  const hasRun = useRef(false); // prevents a double call in React StrictMode (dev)

  const method = searchParams.get("method") || "stripe";
  const success = searchParams.get("success");
  const orderId = searchParams.get("orderId");
  const paypalOrderId = searchParams.get("token"); // PayPal adds this to the return URL

  useEffect(() => {
    if (!token || hasRun.current) return;
    hasRun.current = true;

    const verifyPayment = async () => {
      try {
        const isPaypal = method === "paypal";

        const response = await axios.post(
          backendUrl + (isPaypal ? "/api/order/verifyPaypal" : "/api/order/verifyStripe"),
          isPaypal ? { success, orderId, paypalOrderId } : { success, orderId },
          { headers: { token } }
        );

        if (response.data.success) {
          setCartItems({});
          toast.success("Payment successful");
          navigate("/orders");
        } else {
          toast.error(response.data.message || "Payment was cancelled");
          navigate("/cart");
        }
      } catch (error) {
        console.log(error);
        toast.error(error.message);
        navigate("/cart");
      }
    };

    verifyPayment();
  }, [token, method, success, orderId, paypalOrderId, backendUrl, navigate, setCartItems]);

  return (
    <div className="min-h-[60vh] flex items-center justify-center text-gray-500">
      {token ? "Verifying your payment..." : "Please log in to verify your payment."}
    </div>
  );
};

export default Verify;