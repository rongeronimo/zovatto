import { useCallback, useContext, useEffect, useState } from "react";
import axios from "axios";
import { toast } from "react-toastify";
import { ShopContext } from "../context/ShopContext";
import Title from "../components/Title";

const Orders = () => {
  const { backendUrl, token, currency } = useContext(ShopContext);

  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);

  // Fetches and returns the orders (newest first). Does not set state.
  const fetchOrders = useCallback(async () => {
    const response = await axios.post(
      backendUrl + "/api/order/userorders",
      {},
      { headers: { token } }
    );
    if (!response.data.success) {
      throw new Error(response.data.message);
    }
    return [...response.data.orders].reverse();
  }, [backendUrl, token]);

  // Load on page open, and again if the token changes
  useEffect(() => {
    if (!token) return;
    let ignore = false;

    fetchOrders()
      .then((list) => {
        if (!ignore) setOrders(list);
      })
      .catch((error) => {
        if (ignore) return;
        console.log(error);
        toast.error(error.message);
      })
      .finally(() => {
        if (!ignore) setLoading(false);
      });

    return () => {
      ignore = true;
    };
  }, [token, fetchOrders]);

  // Used by the Track Order button
  const loadOrderData = async () => {
    if (!token) return;
    try {
      setOrders(await fetchOrders());
    } catch (error) {
      console.log(error);
      toast.error(error.message);
    }
  };

  return (
    <div className="border-t pt-16">
      <div className="text-2xl">
        <Title text1={"MY"} text2={"ORDERS"} />
      </div>

      <div>
        {!token && (
          <p className="py-10 text-gray-500">Please log in to see your orders.</p>
        )}

        {token && !loading && orders.length === 0 && (
          <p className="py-10 text-gray-500">You have no orders yet.</p>
        )}

        {token &&
          orders.map((order) => {
            const address = order.address;

            return (
              <div key={order._id} className="border-b text-gray-700 flex flex-col">
                {/* Order header */}
                <div className="py-4 border-t flex flex-col sm:flex-row sm:justify-between gap-2 text-sm">
                  <div>
                    <p>Order #{order._id.slice(-8).toUpperCase()}</p>
                    <p>
                      Date:{" "}
                      <span className="text-gray-400">
                        {new Date(order.date).toDateString()}
                      </span>
                    </p>
                    <p>
                      Payment:{" "}
                      <span className="text-gray-400 uppercase">{order.paymentMethod}</span>
                    </p>
                  </div>
                  {address && (
                    <div className="sm:text-right text-gray-500">
                      <p className="text-gray-700">
                        {address.firstName} {address.lastName}
                      </p>
                      <p>{address.street}</p>
                      <p>
                        {address.city}, {address.state} {address.zipcode}
                      </p>
                      <p>{address.country}</p>
                    </div>
                  )}
                </div>

                {/* Items */}
                {order.items.map((item) => (
                  <div
                    key={`${item._id}-${item.size}`}
                    className="py-4 border-t flex flex-col md:flex-row md:items-center md:justify-between gap-4"
                  >
                    <div className="flex items-start gap-6 text-sm">
                      <img
                        className="w-16 sm:w-20"
                        src={Array.isArray(item.image) ? item.image[0] : item.image}
                        alt={item.name}
                      />
                      <div>
                        <p className="sm:text-base font-medium">{item.name}</p>
                        <div className="flex items-center gap-3 mt-2 text-base text-gray-700">
                          <p className="text-lg">
                            {currency}
                            {item.price}
                          </p>
                          <p>Quantity: {item.quantity}</p>
                          <p>Size: {item.size}</p>
                        </div>
                      </div>
                    </div>
                    <div className="md:w-1/2 flex justify-between">
                      <div className="flex items-center gap-2">
                        <p className="min-w-2 h-2 rounded-full bg-green-500"></p>
                        <p className="text-sm md:text-base">{order.status}</p>
                      </div>
                      <button
                        onClick={loadOrderData}
                        className="border px-4 py-2 text-sm font-medium rounded-sm cursor-pointer"
                      >
                        Track Order
                      </button>
                    </div>
                  </div>
                ))}

                {/* Order total (items + delivery fee, as saved at checkout) */}
                <p className="py-4 border-t text-right font-medium">
                  Total: {currency}
                  {order.amount}
                </p>
              </div>
            );
          })}
      </div>
    </div>
  );
};

export default Orders;