import React from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, ResponsiveContainer, Legend } from 'recharts';

interface HistoryChartProps {
  historyData: any[];
}

const HistoryChart: React.FC<HistoryChartProps> = ({ historyData }) => {
  return (
    <div className="mb-10 bg-[#1b1e25] rounded-xl p-6 shadow-2xl border border-[#20242b]">
      <h3 className="text-xl font-bold text-white mb-6 flex items-center gap-2">
        📊 Lịch sử Số người chơi & Giá
      </h3>
      
      {historyData && historyData.length > 0 ? (
        <div className="h-[400px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={historyData} margin={{ top: 5, right: 10, left: 10, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#2a2e38" vertical={false} />
              <XAxis dataKey="dateLabel" stroke="#8f98a0" tick={{ fill: '#8f98a0' }} tickMargin={10} minTickGap={30} />
              <YAxis yAxisId="left" stroke="#a3d65c" tick={{ fill: '#8f98a0' }} tickFormatter={(v) => v >= 1000 ? `${(v/1000).toFixed(1)}k` : v} axisLine={false} tickLine={false} />
              <YAxis yAxisId="right" orientation="right" stroke="#00aaff" tick={{ fill: '#8f98a0' }} tickFormatter={(v) => v === 0 ? "Free" : `${(v/1000)}k`} axisLine={false} tickLine={false} />
              <RechartsTooltip contentStyle={{ backgroundColor: '#1b1e25', borderColor: '#20242b', color: '#e2e8f0', borderRadius: '8px' }} itemStyle={{ color: '#fff', fontWeight: 'bold' }} labelStyle={{ color: '#8f98a0', fontWeight: 'bold', marginBottom: '5px' }} />
              <Legend verticalAlign="top" height={36}/>
              <Line yAxisId="left" type="monotone" name="Người chơi Online" dataKey="playersNow" stroke="#a3d65c" strokeWidth={3} dot={{ r: 4, fill: '#1b1e25', strokeWidth: 2 }} activeDot={{ r: 8, fill: '#a3d65c' }} />
              <Line yAxisId="right" type="stepAfter" name="Giá bán" dataKey="priceNumber" stroke="#00aaff" strokeWidth={3} dot={false} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      ) : (
        <div className="text-center text-[#8f98a0] py-10 font-medium">⏳ Chưa có đủ dữ liệu lịch sử cho tựa game này.</div>
      )}
    </div>
  );
};

export default HistoryChart;
