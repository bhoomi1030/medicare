import React, { useEffect, useState } from 'react';
import {
  Minus,
  Package,
  Pill,
  Plus,
  Search,
  ShoppingCart,
  Trash2,
} from 'lucide-react';
import { toast } from 'sonner';
import { DashboardLayout } from '../../layouts/DashboardLayout';
import {
  Button,
  Card,
  EmptyState,
  Input,
  LoadingSpinner,
  Pagination,
  Select,
  StatusBadge,
} from '../../components/ui';
import { useAuth } from '../../context/AuthContext';
import { useCart } from '../../context/CartContext';
import { api, getApiErrorMessage } from '../../services/api';
import {
  Medicine,
  Order,
  PaginatedResponse,
  PaginationMeta,
} from '../../types';
import { formatDisplayDate, formatINR } from '../../utils/format';

export function PatientPharmacyPage() {
  const { user } = useAuth();
  const {
    items: cartItems,
    prescriptionId,
    totalPrice,
    addToCart,
    updateQuantity,
    removeItem,
    clearCart,
  } = useCart();

  const [tab, setTab] = useState<'shop' | 'orders'>('shop');
  const [medicines, setMedicines] = useState<Medicine[]>([]);
  const [categories, setCategories] = useState<string[]>([]);
  const [medPagination, setMedPagination] = useState<PaginationMeta | null>(null);
  const [loadingMeds, setLoadingMeds] = useState(true);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('All');
  const [medPage, setMedPage] = useState(1);

  const [orders, setOrders] = useState<Order[]>([]);
  const [orderPagination, setOrderPagination] = useState<PaginationMeta | null>(
    null
  );
  const [loadingOrders, setLoadingOrders] = useState(false);
  const [orderPage, setOrderPage] = useState(1);

  const [shippingAddress, setShippingAddress] = useState(
    user?.patient?.address || ''
  );
  const [checkingOut, setCheckingOut] = useState(false);

  const loadMedicines = async (targetPage = medPage) => {
    setLoadingMeds(true);
    try {
      const [medRes, catRes] = await Promise.all([
        api.get<PaginatedResponse<Medicine>>('/medicines', {
          params: {
            page: targetPage,
            limit: 10,
            ...(search.trim() ? { search: search.trim() } : {}),
            ...(category !== 'All' ? { category } : {}),
          },
        }),
        api.get<{ categories: string[] }>('/medicines/categories'),
      ]);
      setMedicines(medRes.data.data);
      setMedPagination(medRes.data.pagination);
      setCategories(catRes.data.categories);
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to fetch medicines'));
    } finally {
      setLoadingMeds(false);
    }
  };

  const loadOrders = async (targetPage = orderPage) => {
    setLoadingOrders(true);
    try {
      const res = await api.get<PaginatedResponse<Order>>('/orders', {
        params: { page: targetPage, limit: 10 },
      });
      setOrders(res.data.data);
      setOrderPagination(res.data.pagination);
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to fetch orders'));
    } finally {
      setLoadingOrders(false);
    }
  };

  useEffect(() => {
    loadMedicines(medPage);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [medPage, category]);

  useEffect(() => {
    if (tab === 'orders') {
      loadOrders(orderPage);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab, orderPage]);

  const handleCheckout = async (e: React.FormEvent) => {
    e.preventDefault();
    if (cartItems.length === 0) {
      toast.error('Your cart is empty.');
      return;
    }
    setCheckingOut(true);
    try {
      await api.post('/orders', {
        ...(prescriptionId ? { prescriptionId } : {}),
        ...(shippingAddress.trim()
          ? { shippingAddress: shippingAddress.trim() }
          : {}),
        items: cartItems.map((i) => ({
          medicineId: i.medicine.id,
          quantity: i.quantity,
        })),
      });
      toast.success('Order placed! Pharmacy stock updated.');
      clearCart();
      loadMedicines(medPage);
      setTab('orders');
      loadOrders(1);
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Checkout failed'));
    } finally {
      setCheckingOut(false);
    }
  };

  return (
    <DashboardLayout
      title="MediCare Pharmacy"
      subtitle="Order genuine medicines directly from live hospital inventory"
      actions={
        <div className="flex gap-2">
          <Button
            size="sm"
            variant={tab === 'shop' ? 'primary' : 'outline'}
            onClick={() => setTab('shop')}
          >
            <Pill className="h-3.5 w-3.5" />
            Browse Medicines
          </Button>
          <Button
            size="sm"
            variant={tab === 'orders' ? 'primary' : 'outline'}
            onClick={() => setTab('orders')}
          >
            <Package className="h-3.5 w-3.5" />
            My Orders
          </Button>
        </div>
      }
    >
      {tab === 'shop' ? (
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Medicine Catalog */}
          <div className="space-y-4 lg:col-span-8">
            <Card className="p-4">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  setMedPage(1);
                  loadMedicines(1);
                }}
                className="flex flex-wrap gap-3"
              >
                <div className="relative min-w-[200px] flex-1">
                  <Search className="absolute left-3.5 top-2.5 h-4 w-4 text-slate-400" />
                  <Input
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search medicines..."
                    className="pl-10"
                  />
                </div>
                <Select
                  className="w-44"
                  value={category}
                  onChange={(e) => {
                    setCategory(e.target.value);
                    setMedPage(1);
                  }}
                >
                  <option value="All">All Categories</option>
                  {categories.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </Select>
                <Button type="submit" size="sm">
                  Search
                </Button>
              </form>
            </Card>

            {loadingMeds ? (
              <LoadingSpinner label="Loading pharmacy inventory..." />
            ) : medicines.length === 0 ? (
              <EmptyState
                icon={<Pill className="h-6 w-6" />}
                title="No medicines found"
                description="Try another search term or category."
              />
            ) : (
              <>
                <div className="grid gap-4 sm:grid-cols-2">
                  {medicines.map((med) => {
                    const blocked = med.isOutOfStock || med.isExpired;
                    return (
                      <Card
                        key={med.id}
                        className="flex flex-col justify-between p-4"
                      >
                        <div>
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <h3 className="text-sm font-bold text-slate-900">
                                {med.name}
                              </h3>
                              <p className="text-xs text-teal-800">
                                {med.category}
                              </p>
                            </div>
                            <span className="text-sm font-bold text-slate-900">
                              {formatINR(med.price)}
                            </span>
                          </div>
                          <p className="mt-2 line-clamp-2 text-xs text-slate-500">
                            {med.description}
                          </p>
                        </div>

                        <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3">
                          <div className="flex flex-col gap-1">
                            {med.isExpired ? (
                              <StatusBadge status="EXPIRED" />
                            ) : med.isOutOfStock ? (
                              <StatusBadge status="OUT_OF_STOCK" />
                            ) : med.isLowStock ? (
                              <span className="text-xs font-semibold text-amber-700">
                                Low stock • {med.stock} left
                              </span>
                            ) : (
                              <span className="text-xs font-medium text-emerald-700">
                                In stock • {med.stock}
                              </span>
                            )}
                            <span className="text-[11px] text-slate-400">
                              Exp: {formatDisplayDate(med.expiryDate)}
                            </span>
                          </div>

                          <Button
                            size="sm"
                            disabled={blocked}
                            onClick={() => {
                              addToCart(med, 1);
                              toast.success(`Added ${med.name} to cart`);
                            }}
                          >
                            {med.isExpired
                              ? 'Expired'
                              : med.isOutOfStock
                                ? 'Out of stock'
                                : 'Add'}
                          </Button>
                        </div>
                      </Card>
                    );
                  })}
                </div>
                <Pagination
                  meta={medPagination}
                  onPageChange={(p) => setMedPage(p)}
                />
              </>
            )}
          </div>

          {/* Cart & Checkout */}
          <div className="lg:col-span-4">
            <Card className="sticky top-24 p-5">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <div className="flex items-center gap-2">
                  <ShoppingCart className="h-4 w-4 text-teal-800" />
                  <h2 className="text-base font-bold text-slate-900">
                    Medicine Cart
                  </h2>
                </div>
                {cartItems.length > 0 && (
                  <button
                    type="button"
                    onClick={clearCart}
                    className="text-xs font-medium text-rose-600 hover:underline"
                  >
                    Clear
                  </button>
                )}
              </div>

              {cartItems.length === 0 ? (
                <p className="py-8 text-center text-sm text-slate-500">
                  Add medicines from the catalog or from your prescriptions.
                </p>
              ) : (
                <form onSubmit={handleCheckout} className="mt-4 space-y-4">
                  <div className="max-h-72 space-y-3 overflow-y-auto pr-1">
                    {cartItems.map((item) => (
                      <div
                        key={item.medicine.id}
                        className="flex items-center justify-between gap-2 rounded-lg border border-slate-100 p-2.5"
                      >
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-xs font-semibold text-slate-900">
                            {item.medicine.name}
                          </p>
                          <p className="text-[11px] text-slate-500">
                            {formatINR(item.medicine.price)} × {item.quantity} (avail:{' '}
                            {item.medicine.stock})
                          </p>
                        </div>

                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() =>
                              updateQuantity(item.medicine.id, item.quantity - 1)
                            }
                            className="rounded border border-slate-200 p-1 hover:bg-slate-100"
                          >
                            <Minus className="h-3 w-3" />
                          </button>
                          <span className="w-6 text-center text-xs font-semibold">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              updateQuantity(item.medicine.id, item.quantity + 1)
                            }
                            className="rounded border border-slate-200 p-1 hover:bg-slate-100"
                          >
                            <Plus className="h-3 w-3" />
                          </button>
                          <button
                            type="button"
                            onClick={() => removeItem(item.medicine.id)}
                            className="ml-1 rounded p-1 text-rose-500 hover:bg-rose-50"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-600">
                      Delivery Address
                    </label>
                    <Input
                      value={shippingAddress}
                      onChange={(e) => setShippingAddress(e.target.value)}
                      placeholder="Enter delivery address..."
                    />
                  </div>

                  <div className="border-t border-slate-100 pt-3">
                    <div className="flex justify-between text-sm font-bold text-slate-900">
                      <span>Total Payable</span>
                      <span>{formatINR(totalPrice)}</span>
                    </div>
                    <Button
                      type="submit"
                      className="mt-4 w-full"
                      size="lg"
                      disabled={checkingOut}
                    >
                      {checkingOut ? 'Placing order...' : 'Checkout & Place Order'}
                    </Button>
                  </div>
                </form>
              )}
            </Card>
          </div>
        </div>
      ) : loadingOrders ? (
        <LoadingSpinner label="Loading your medicine orders..." />
      ) : orders.length === 0 ? (
        <EmptyState
          icon={<Package className="h-6 w-6" />}
          title="No orders yet"
          description="Your medicine orders will appear here after checkout."
          action={
            <Button size="sm" onClick={() => setTab('shop')}>
              Browse Medicines
            </Button>
          }
        />
      ) : (
        <div className="space-y-4">
          {orders.map((order) => (
            <Card key={order.id} className="p-5">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
                <div>
                  <p className="text-sm font-bold text-slate-900">
                    Order #ORD-{order.id}
                  </p>
                  <p className="text-xs text-slate-500">
                    Placed on {formatDisplayDate(order.createdAt)}
                    {order.shippingAddress ? ` • ${order.shippingAddress}` : ''}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-base font-bold text-slate-900">
                    {formatINR(order.totalAmount)}
                  </span>
                  <StatusBadge status={order.status} />
                </div>
              </div>
              <div className="mt-3 space-y-1.5 text-sm">
                {order.items.map((item) => (
                  <div
                    key={item.id}
                    className="flex justify-between text-slate-700"
                  >
                    <span>
                      {item.medicineName} × {item.quantity}
                    </span>
                    <span className="font-medium">
                      {formatINR(item.lineTotal)}
                    </span>
                  </div>
                ))}
              </div>
            </Card>
          ))}
          <Pagination
            meta={orderPagination}
            onPageChange={(p) => setOrderPage(p)}
          />
        </div>
      )}
    </DashboardLayout>
  );
}
