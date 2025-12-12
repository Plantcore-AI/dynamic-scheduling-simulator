'use client';

import React from 'react';
import { Plus, Trash } from 'lucide-react';
import { RushOrder } from '../types/scheduler';

interface OrderInputTableProps {
  orders: RushOrder[];
  onUpdate: (index: number, patch: Partial<RushOrder>) => void;
  onAdd: () => void;
  onRemove: (index: number) => void;
}

const validate = (order: RushOrder) => {
  const errors: Partial<Record<keyof RushOrder, string>> = {};
  if (!order.id.trim()) errors.id = '订单号必填';
  if (!order.due) errors.due = '交期必填';
  if (order.qty <= 0 || Number.isNaN(order.qty)) errors.qty = '数量需大于 0';
  return errors;
};

export const OrderInputTable: React.FC<OrderInputTableProps> = ({
  orders,
  onUpdate,
  onAdd,
  onRemove,
}) => (
  <div className="space-y-3">
    <div className="flex items-center justify-between">
      <div>
        <p className="text-xs uppercase tracking-wide text-slate-500">急单池</p>
        <h4 className="text-sm font-semibold text-slate-900">可编辑表格</h4>
      </div>
      <button
        type="button"
        onClick={onAdd}
        className="inline-flex items-center gap-1 rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white shadow-sm transition hover:bg-blue-700"
      >
        <Plus className="h-4 w-4" />
        添加一行
      </button>
    </div>

    <div className="overflow-hidden rounded-xl border border-slate-100 bg-white shadow-sm">
      <div className="max-h-72 overflow-auto">
        <table className="min-w-full text-sm">
          <thead className="bg-slate-50 text-slate-600">
            <tr>
              <th className="px-3 py-2 text-left">订单号</th>
              <th className="px-3 py-2 text-left">数量</th>
              <th className="px-3 py-2 text-left">交期</th>
              <th className="px-3 py-2 text-left">优先级</th>
              <th className="px-3 py-2 text-left">硬交期</th>
              <th className="px-3 py-2 text-left"></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {orders.map((order, index) => {
              const errors = validate(order);
              return (
                <tr key={order.id + index} className="hover:bg-slate-50">
                  <td className="px-3 py-2 align-top">
                    <input
                      className="w-full rounded-md border border-slate-200 px-2 py-1 text-sm focus:border-blue-500 focus:outline-none"
                      value={order.id}
                      onChange={(e) => onUpdate(index, { id: e.target.value })}
                      placeholder="如 VIP-23019"
                    />
                    {errors.id && <p className="mt-1 text-xs text-red-500">{errors.id}</p>}
                  </td>
                  <td className="px-3 py-2 align-top">
                    <input
                      type="number"
                      className="w-full rounded-md border border-slate-200 px-2 py-1 text-sm focus:border-blue-500 focus:outline-none"
                      value={order.qty}
                      min={1}
                      onChange={(e) => onUpdate(index, { qty: Number(e.target.value) })}
                    />
                    {errors.qty && <p className="mt-1 text-xs text-red-500">{errors.qty}</p>}
                  </td>
                  <td className="px-3 py-2 align-top">
                    <input
                      type="date"
                      className="w-full rounded-md border border-slate-200 px-2 py-1 text-sm focus:border-blue-500 focus:outline-none"
                      value={order.due}
                      onChange={(e) => onUpdate(index, { due: e.target.value })}
                    />
                    {errors.due && <p className="mt-1 text-xs text-red-500">{errors.due}</p>}
                  </td>
                  <td className="px-3 py-2 align-top">
                    <select
                      className="w-full rounded-md border border-slate-200 px-2 py-1 text-sm focus:border-blue-500 focus:outline-none"
                      value={order.priority}
                      onChange={(e) =>
                        onUpdate(index, { priority: e.target.value as RushOrder['priority'] })
                      }
                    >
                      <option value="高">高</option>
                      <option value="中">中</option>
                      <option value="低">低</option>
                    </select>
                  </td>
                  <td className="px-3 py-2 align-top">
                    <label className="flex items-center gap-2 text-sm text-slate-700">
                      <input
                        type="checkbox"
                        className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                        checked={order.hardDue}
                        onChange={(e) => onUpdate(index, { hardDue: e.target.checked })}
                      />
                      是
                    </label>
                  </td>
                  <td className="px-3 py-2 text-right align-top">
                    <button
                      type="button"
                      onClick={() => onRemove(index)}
                      className="text-xs text-red-500 hover:text-red-600"
                      aria-label="删除"
                    >
                      <Trash className="h-4 w-4" />
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  </div>
);

export default OrderInputTable;
