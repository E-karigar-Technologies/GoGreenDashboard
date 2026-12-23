import React, { useState, useEffect } from 'react';
import { Row, Col, Card, Tabs, Badge, Button, Table, Image, Select, Typography, Avatar, Divider, Space, Tag, Input, Spin, message, Modal, DatePicker, Form, Tooltip as AntTooltip, Popover, Alert } from 'antd';
import DateRangeSelector from '../../../components/DateRangeSelector';
import { useParams } from 'react-router-dom';
import {
  DollarSign,
  ShoppingCart,
  User,
  Package,
  Phone,
  Mail,
  MapPin,
  FileText,
  Banknote,
  Eye,
  Calendar,
  CreditCard,
  Clock,
  Car,
  ShieldCheck,
  CheckCircle,
  AlertCircle,
  Wallet,
  TrendingUp,
  TrendingDown
} from 'lucide-react';
import { EyeOutlined, SearchOutlined, ReloadOutlined, EditOutlined, SyncOutlined, CheckCircleOutlined, ClockCircleOutlined, CloseCircleOutlined, UserOutlined, BankOutlined, FileTextOutlined, InfoCircleOutlined, QuestionCircleOutlined, StopOutlined, PlusOutlined, MinusOutlined } from '@ant-design/icons';
import { ResponsiveContainer, Tooltip, AreaChart, Area, CartesianGrid, XAxis, YAxis, Legend, PieChart, Pie, Cell } from 'recharts';
import dayjs from 'dayjs';
import { getRiderById, getRiderShares, getRiderWithdrawalsById, getRiderWithdrawals, updateRiderWithdrawal, updateRiderPaymentTransactionStatus } from '../../../services/apiService';
import { formatPhone } from '../../../services/utils/gen_utility';

const { TabPane } = Tabs;

// Helper to format rider withdrawal status badges (matching rider-withdrawals page)
const getWithdrawalStatusInfo = (statusStr) => {
  const status = String(statusStr || 'Pending').toLowerCase().trim();
  switch (status) {
    case 'approved':
      return {
        label: 'Approved',
        color: 'processing',
        icon: <SyncOutlined spin />,
        title: 'Approved (In Progress)',
        meaning: 'Request verified and authorized. Payout is in transit / queued for bank transfer.',
      };
    case 'completed':
    case 'success':
    case 'paid':
      return {
        label: 'Completed',
        color: 'success',
        icon: <CheckCircleOutlined />,
        title: 'Completed (Paid)',
        meaning: 'Funds successfully transferred to rider bank account. Transaction complete with UTR reference.',
      };
    case 'failed':
      return {
        label: 'Failed',
        color: 'error',
        icon: <CloseCircleOutlined />,
        title: 'Bank Transfer Failed',
        meaning: 'Transfer failed due to incorrect account number, invalid transit/IFSC, or bank gateway error.',
      };
    case 'rejected':
      return {
        label: 'Rejected',
        color: 'error',
        icon: <CloseCircleOutlined />,
        title: 'Declined by Admin',
        meaning: 'Withdrawal declined by admin due to policy violation or disputed orders. Funds remain in wallet.',
      };
    case 'cancelled':
    case 'canceled':
      return {
        label: 'Cancelled',
        color: 'error',
        icon: <CloseCircleOutlined />,
        title: 'Cancelled',
        meaning: 'Withdrawal was cancelled before payment processing.',
      };
    case 'pending':
    default:
      return {
        label: 'Pending',
        color: 'warning',
        icon: <ClockCircleOutlined />,
        title: 'Pending Review',
        meaning: 'New withdrawal request submitted. Awaiting admin review and bank account verification.',
      };
  }
};

// Reusable Status Guide Popover Content for Wallet & Transactions
const StatusGuidePopoverContent = () => (
  <div style={{ maxWidth: 440, padding: '4px 0' }}>
    <div style={{ fontWeight: 700, fontSize: 13.5, color: '#0f172a', marginBottom: 10, display: 'flex', alignItems: 'center', gap: 6, borderBottom: '1px solid #f1f5f9', paddingBottom: 6 }}>
      <InfoCircleOutlined style={{ color: '#2563eb' }} />
      Withdrawal Status Meanings & Guide
    </div>
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      <div style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}>
        <Tag color="warning" icon={<ClockCircleOutlined />} style={{ minWidth: 95, textAlign: 'center', margin: 0, fontWeight: 600 }}>
          Pending
        </Tag>
        <div style={{ fontSize: 11.5, color: '#475569', lineHeight: 1.4 }}>
          <strong style={{ color: '#b45309' }}>Awaiting Review:</strong> Request submitted by rider. Awaiting admin review and bank account verification before money is sent.
        </div>
      </div>

      <div style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}>
        <Tag color="processing" icon={<SyncOutlined spin />} style={{ minWidth: 95, textAlign: 'center', margin: 0, fontWeight: 600 }}>
          Approved
        </Tag>
        <div style={{ fontSize: 11.5, color: '#475569', lineHeight: 1.4 }}>
          <strong style={{ color: '#0284c7' }}>Authorized / In Transit:</strong> Admin verified the request. Payment has been approved and is queued/processing with the bank.
        </div>
      </div>

      <div style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}>
        <Tag color="success" icon={<CheckCircleOutlined />} style={{ minWidth: 95, textAlign: 'center', margin: 0, fontWeight: 600 }}>
          Completed
        </Tag>
        <div style={{ fontSize: 11.5, color: '#475569', lineHeight: 1.4 }}>
          <strong style={{ color: '#16a34a' }}>Paid & Closed:</strong> Funds successfully deposited into rider bank account. UTR / Transaction Reference is attached.
        </div>
      </div>

      <div style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}>
        <Tag color="error" icon={<CloseCircleOutlined />} style={{ minWidth: 95, textAlign: 'center', margin: 0, fontWeight: 600 }}>
          Failed
        </Tag>
        <div style={{ fontSize: 11.5, color: '#475569', lineHeight: 1.4 }}>
          <strong style={{ color: '#dc2626' }}>Transfer Failed:</strong> Bank or payment gateway rejected the transfer (e.g. incorrect account/transit/IFSC number, account closed, or timeout).
        </div>
      </div>

      <div style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}>
        <Tag color="error" icon={<CloseCircleOutlined />} style={{ minWidth: 95, textAlign: 'center', margin: 0, fontWeight: 600 }}>
          Rejected
        </Tag>
        <div style={{ fontSize: 11.5, color: '#475569', lineHeight: 1.4 }}>
          <strong style={{ color: '#dc2626' }}>Declined by Admin:</strong> Request rejected by admin due to policy discrepancies, dispute, or invalid bank details. Funds stay in wallet balance.
        </div>
      </div>
    </div>
  </div>
);


// Theme palette
const THEME = {
  primary: '#088B46',
  secondary: '#0AA95A',
  warning: '#faad14',
  danger: '#f5222d',
  success: '#52c41a',
  info: '#1890ff',
  background: '#f0f2f5',
  cardBackground: '#ffffff',
  textPrimary: '#000000',
  textSecondary: '#8c8c8c',
  border: '#f0f0f0'
};

const InfoRow = ({ icon, label, value }) => (
  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '10px 0', borderBottom: '1px solid #f1f5f9' }}>
    <div style={{ display: 'flex', alignItems: 'center', gap: 10, color: '#64748b', fontSize: 13 }}>
      {icon}
      <span>{label}</span>
    </div>
    <div style={{ fontWeight: 600, color: '#0f172a', fontSize: 13, textAlign: 'right' }}>
      {value || 'N/A'}
    </div>
  </div>
);

const iconWrapperStyle = {
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  width: 36,
  height: 36,
  borderRadius: 8,
  margin: 0,
};

export const computeOrderFinancials = (order) => {
  if (!order) return { itemsPrice: 0, delCharge: 0, fastDelCharge: 0, tipAmt: 0, tipPct: 0, overallAmt: 0, baseRiderShare: 0, totalRiderShare: 0, vendorShare: 0 };

  const itemsPrice = Number(order.items_price || order.total_price || 0);
  const delCharge = Number(order.rider_deliveryCharge || 0);
  const fastDelCharge = Number(order.fast_delivery_charges || 0);

  let tipAmt = Number(order.tip_amount || 0);
  const tipPct = Number(order.tip_percentage || 0);

  if (tipAmt === 0 && tipPct > 0 && itemsPrice > 0) {
    tipAmt = (itemsPrice * tipPct) / 100;
  }

  let overallAmt = Number(order.overall_amount || 0);
  const calculatedSum = itemsPrice + delCharge + fastDelCharge + tipAmt;

  if (!overallAmt || overallAmt <= 0) {
    overallAmt = calculatedSum;
  }

  const baseRiderShare = Number(order.rider_share !== undefined && order.rider_share !== null ? order.rider_share : 0);
  const totalRiderShare = baseRiderShare + tipAmt;
  const vendorShare = Number(order.vendor_share || 0);

  return {
    itemsPrice,
    delCharge,
    fastDelCharge,
    tipAmt,
    tipPct,
    overallAmt,
    baseRiderShare,
    totalRiderShare,
    vendorShare
  };
};

const RiderDashboard = () => {
  // State management - default active tab set to "5" (All Orders & Analytics)
  const [activeTab, setActiveTab] = useState("5");
  const [selectedStart, setSelectedStart] = useState(null);
  const [selectedEnd, setSelectedEnd] = useState(null);
  const [tempStart, setTempStart] = useState(null);
  const [tempEnd, setTempEnd] = useState(null);
  const [datePreset, setDatePreset] = useState('all');

  const params = useParams();
  const routeRiderId = params?.riderId || params?.id || window.location.pathname.split('/').pop();
  const riderIdNumber = Number(routeRiderId);

  // Rider data (fetched dynamically)
  const [riderData, setRiderData] = useState(null);
  const [loading, setLoading] = useState(true);

  // Rider orders filter state
  const [orderSearch, setOrderSearch] = useState('');
  const [orderStatusFilter, setOrderStatusFilter] = useState('all');
  const [orderTypeFilter, setOrderTypeFilter] = useState('all');
  const [selectedRiderOrder, setSelectedRiderOrder] = useState(null);

  // Rider Wallet & Transactions state
  const [walletLoading, setWalletLoading] = useState(false);
  const [walletWithdrawals, setWalletWithdrawals] = useState([]);
  const [riderSharesData, setRiderSharesData] = useState(null);
  const [selectedWithdrawalDetail, setSelectedWithdrawalDetail] = useState(null);

  // Rider Withdrawal Status Update State & Form (same as rider-withdrawals page)
  const [withdrawalUpdateForm] = Form.useForm();
  const [withdrawalUpdateModalOpen, setWithdrawalUpdateModalOpen] = useState(false);
  const [selectedWithdrawalRecord, setSelectedWithdrawalRecord] = useState(null);
  const [withdrawalUpdating, setWithdrawalUpdating] = useState(false);

  // Rider Payment Transaction Block / Unblock state (users.payment_transaction_status: 0 = working, 1 = blocked)
  const [txBlockModalVisible, setTxBlockModalVisible] = useState(false);
  const [txUnblockModalVisible, setTxUnblockModalVisible] = useState(false);
  const [txBlockLoading, setTxBlockLoading] = useState(false);
  const [txUnblockLoading, setTxUnblockLoading] = useState(false);
  const [txBlockReason, setTxBlockReason] = useState('Suspicious Financial Activity');
  const [txBlockRemarks, setTxBlockRemarks] = useState('');

  const handleConfirmTxBlock = async () => {
    setTxBlockLoading(true);
    const finalRemark = txBlockReason === 'Other' && txBlockRemarks.trim()
      ? txBlockRemarks.trim()
      : [txBlockReason, txBlockRemarks.trim()].filter(Boolean).join(' - ');

    const res = await updateRiderPaymentTransactionStatus(riderIdNumber, 1, finalRemark);
    setTxBlockLoading(false);
    if (res && res.success !== false) {
      message.success('Rider payment transactions have been blocked. Bank withdrawals are stopped.');
      setRiderData((prev) => (prev ? { ...prev, payment_transaction_status: 1, payment_block_remark: finalRemark, payment_transaction_remark: finalRemark } : prev));
      setTxBlockModalVisible(false);
    } else {
      message.error(res?.error?.message || res?.message || res?.error || 'Failed to block payment transactions');
    }
  };

  const handleConfirmTxUnblock = async () => {
    setTxUnblockLoading(true);
    const res = await updateRiderPaymentTransactionStatus(riderIdNumber, 0, '');
    setTxUnblockLoading(false);
    if (res && res.success !== false) {
      message.success('Rider payment transactions have been unblocked. Bank withdrawals are now allowed.');
      setRiderData((prev) => (prev ? { ...prev, payment_transaction_status: 0, payment_block_remark: null, payment_transaction_remark: null } : prev));
      setTxUnblockModalVisible(false);
    } else {
      message.error(res?.error?.message || res?.message || res?.error || 'Failed to unblock payment transactions');
    }
  };

  const handleOpenWithdrawalUpdateModal = (record) => {
    const raw = record?.rawRecord || record;
    setSelectedWithdrawalRecord(raw);
    const txnRefVal = raw?.transaction_ref || raw?.transaction_reference || '';
    withdrawalUpdateForm.setFieldsValue({
      status: raw?.status || raw?.withdrawal_status || 'Approved',
      admin_remarks: raw?.admin_remarks || '',
      transaction_ref: txnRefVal,
    });
    setWithdrawalUpdateModalOpen(true);
  };

  const handleWithdrawalUpdateSubmit = async (values) => {
    if (!selectedWithdrawalRecord) return;
    setWithdrawalUpdating(true);

    const payload = {
      id: selectedWithdrawalRecord.id,
      status: values.status,
      admin_remarks: values.admin_remarks || '',
      transaction_ref: values.transaction_ref || '',
      transaction_reference: values.transaction_ref || '',
    };

    const res = await updateRiderWithdrawal(payload);
    setWithdrawalUpdating(false);
    if (res && res.success !== false) {
      message.success(res.message || 'Rider withdrawal status updated successfully!');
      setWithdrawalUpdateModalOpen(false);
      fetchWalletData();
      if (selectedWithdrawalDetail?.id === selectedWithdrawalRecord.id) {
        setSelectedWithdrawalDetail((prev) => prev ? {
          ...prev,
          status: values.status,
          withdrawal_status: values.status,
          admin_remarks: values.admin_remarks || '',
          transaction_ref: values.transaction_ref || '',
          transaction_reference: values.transaction_ref || ''
        } : null);
      }
    } else {
      message.error(res?.error?.message || res?.message || res?.error || 'Failed to update rider withdrawal status');
    }
  };

  const [walletStatusFilter, setWalletStatusFilter] = useState('all');
  const [walletSearch, setWalletSearch] = useState('');
  const [walletDateRange, setWalletDateRange] = useState(null);

  // Fetch Rider Wallet data (Shares & Withdrawals)
  const fetchWalletData = React.useCallback(async () => {
    if (!riderIdNumber) return;
    setWalletLoading(true);
    try {
      const [sharesRes, withdrawalsRes] = await Promise.allSettled([
        getRiderShares(riderIdNumber),
        getRiderWithdrawalsById(riderIdNumber),
      ]);

      if (sharesRes.status === 'fulfilled' && sharesRes.value?.success) {
        const rawShares = sharesRes.value.data;
        const sharesPayload =
          rawShares?.data && typeof rawShares.data === 'object' && !Array.isArray(rawShares.data)
            ? rawShares.data
            : rawShares;
        setRiderSharesData(sharesPayload);
      }

      let wList = [];
      if (
        withdrawalsRes.status === 'fulfilled' &&
        withdrawalsRes.value?.success &&
        Array.isArray(withdrawalsRes.value.data)
      ) {
        wList = withdrawalsRes.value.data;
      }

      // If specific rider withdrawals endpoint returns empty, check all-rider-withdrawals as fallback
      if (!wList || wList.length === 0) {
        try {
          const allWdrRes = await getRiderWithdrawals('all');
          if (allWdrRes?.success && Array.isArray(allWdrRes.data)) {
            wList = allWdrRes.data.filter(
              (w) =>
                Number(w.rider_id) === riderIdNumber ||
                Number(w.rider?.id) === riderIdNumber
            );
          }
        } catch (e) {
          console.warn('Fallback fetch of all rider withdrawals failed:', e);
        }
      }

      setWalletWithdrawals(wList || []);
    } catch (err) {
      console.error('Error fetching rider wallet data:', err);
    } finally {
      setWalletLoading(false);
    }
  }, [riderIdNumber]);

  useEffect(() => {
    fetchWalletData();
  }, [fetchWalletData]);

  // Wallet summary metrics & withdrawal transaction ledger
  const walletSummary = React.useMemo(() => {
    const sharesOrders = Array.isArray(riderSharesData?.orders) ? riderSharesData.orders : null;
    const riderOrders = Array.isArray(riderData?.orders) ? riderData.orders : [];
    const isFromSharesApi = !!sharesOrders && sharesOrders.length > 0;
    const ordersList = isFromSharesApi ? sharesOrders : riderOrders;

    let computedTotalEarnings = 0;
    let computedDeliveredCount = 0;

    ordersList.forEach((order) => {
      const isDelivered = isFromSharesApi ? true : Number(order.order_status) === 4;
      if (isDelivered) {
        let orderEarnings = 0;
        if (order.rider_share !== undefined && order.rider_share !== null) {
          const base = Number(order.rider_share || 0);
          let tip = Number(order.tip_amount || 0);
          const tipPct = Number(order.tip_percentage || 0);
          if (tip === 0 && tipPct > 0) {
            const items = Number(order.items_price || order.total_price || 0);
            tip = (items * tipPct) / 100;
          }
          orderEarnings = base + tip;
        } else {
          const { totalRiderShare } = computeOrderFinancials(order);
          orderEarnings = totalRiderShare;
        }

        computedTotalEarnings += orderEarnings;
        computedDeliveredCount += 1;
      }
    });

    // Use total_rider_share & total_orders_count from /order/getvendorshares API as source of truth
    const totalDeliveredEarnings =
      riderSharesData &&
      riderSharesData.total_rider_share !== undefined &&
      riderSharesData.total_rider_share !== null
        ? Number(riderSharesData.total_rider_share)
        : computedTotalEarnings;

    const deliveredOrdersCount =
      riderSharesData &&
      riderSharesData.total_orders_count !== undefined &&
      riderSharesData.total_orders_count !== null
        ? Number(riderSharesData.total_orders_count)
        : computedDeliveredCount;

    let totalCompletedWithdrawals = 0;
    let totalPendingWithdrawals = 0;
    let completedWithdrawalsCount = 0;
    let pendingWithdrawalsCount = 0;
    const withdrawalTransactions = [];

    (walletWithdrawals || []).forEach((w) => {
      const amt = Number(w.amount || w.requested_amount || 0);
      const rawStatus = String(w.status || w.withdrawal_status || 'pending').toLowerCase().trim();
      const isCompleted = ['completed', 'approved', 'success', 'paid'].includes(rawStatus);
      const isPending = rawStatus === 'pending';

      if (isCompleted) {
        totalCompletedWithdrawals += amt;
        completedWithdrawalsCount += 1;
      } else if (isPending) {
        totalPendingWithdrawals += amt;
        pendingWithdrawalsCount += 1;
      }

      let statusColor = 'orange';
      let statusLabel = 'Pending';
      if (isCompleted) {
        statusColor = 'green';
        statusLabel = 'Completed';
      } else if (['rejected', 'failed', 'cancelled', 'canceled'].includes(rawStatus)) {
        statusColor = 'red';
        statusLabel = rawStatus.charAt(0).toUpperCase() + rawStatus.slice(1);
      }

      const bankName = w.bank_name || w.bank_details?.bank_name || riderData?.bank_name || 'Bank Account';
      const accNo = w.account_number || w.bank_details?.account_number || riderData?.account_number;
      const maskedAcc = accNo ? `••••${String(accNo).slice(-4)}` : '';
      const dateVal = w.created_at || w.date || w.requested_at;
      const ref = w.transaction_ref || w.transaction_reference;

      withdrawalTransactions.push({
        key: `wdr-${w.id || w.payout_id || Math.random()}`,
        id: w.id,
        uid: w.payout_id || (w.id ? `WDR#${w.id}` : 'WDR'),
        type: 'withdrawal',
        typeLabel: 'Withdrawal',
        title: `Payout Request ${w.payout_id || (w.id ? `#${w.id}` : '')}`,
        subtitle: `To: ${bankName} ${maskedAcc} ${ref ? `• Ref: ${ref}` : ''}`.trim(),
        date: dateVal,
        amount: amt,
        status: rawStatus,
        statusLabel,
        statusColor,
        rawRecord: w,
        category: 'withdrawal',
      });
    });

    const availableBalance = Math.max(0, totalDeliveredEarnings - totalCompletedWithdrawals);

    const allTransactions = [...withdrawalTransactions];
    allTransactions.sort((a, b) => {
      const timeA = a.date ? new Date(a.date).getTime() : 0;
      const timeB = b.date ? new Date(b.date).getTime() : 0;
      return timeB - timeA;
    });

    return {
      totalDeliveredEarnings,
      deliveredOrdersCount,
      totalCompletedWithdrawals,
      completedWithdrawalsCount,
      totalPendingWithdrawals,
      pendingWithdrawalsCount,
      availableBalance,
      allTransactions,
    };
  }, [riderSharesData, riderData, walletWithdrawals]);

  // Filtered wallet withdrawal transactions
  const filteredWalletTransactions = React.useMemo(() => {
    return walletSummary.allTransactions.filter((item) => {
      if (walletStatusFilter !== 'all') {
        if (walletStatusFilter === 'completed' && !['completed', 'approved', 'success', 'paid'].includes(item.status)) return false;
        if (walletStatusFilter === 'pending' && item.status !== 'pending') return false;
        if (walletStatusFilter === 'rejected' && !['rejected', 'failed', 'cancelled', 'canceled'].includes(item.status)) return false;
      }

      if (walletDateRange && walletDateRange[0] && walletDateRange[1]) {
        if (!item.date) return false;
        const itemTime = dayjs(item.date);
        if (!itemTime.isValid()) return false;
        const start = dayjs(walletDateRange[0]).startOf('day');
        const end = dayjs(walletDateRange[1]).endOf('day');
        if (itemTime.isBefore(start) || itemTime.isAfter(end)) return false;
      }

      if (walletSearch.trim()) {
        const query = walletSearch.toLowerCase().trim();
        const matchesUid = String(item.uid || '').toLowerCase().includes(query);
        const matchesTitle = String(item.title || '').toLowerCase().includes(query);
        const matchesSubtitle = String(item.subtitle || '').toLowerCase().includes(query);
        const matchesAmount = String(item.amount || '').includes(query);
        if (!matchesUid && !matchesTitle && !matchesSubtitle && !matchesAmount) return false;
      }

      return true;
    });
  }, [walletSummary.allTransactions, walletStatusFilter, walletDateRange, walletSearch]);

  const renderPlusExpandIcon = ({ expanded, onExpand, record }) => (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation();
        onExpand(record, e);
      }}
      style={{
        width: 22,
        height: 22,
        borderRadius: '50%',
        border: expanded ? '1px solid #cbd5e1' : '1px solid #86efac',
        background: expanded ? '#f1f5f9' : '#f0fdf4',
        color: expanded ? '#64748b' : '#16a34a',
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        cursor: 'pointer',
        fontSize: 11,
        padding: 0,
        transition: 'all 0.2s',
      }}
      title={expanded ? 'Collapse extra details' : 'Expand extra columns & details'}
    >
      {expanded ? <MinusOutlined /> : <PlusOutlined />}
    </button>
  );

  const renderExpandedWalletRow = (record) => {
    const d = record.date ? dayjs(record.date) : null;
    const info = getWithdrawalStatusInfo(record.status || record.statusLabel);
    return (
      <div style={{ background: '#f8fafc', padding: 14, borderRadius: 8, border: '1px solid #e2e8f0' }}>
        <Row gutter={[16, 12]}>
          <Col xs={24} sm={12} md={8}>
            <div style={{ fontSize: 11, fontWeight: 700, color: '#64748b', textTransform: 'uppercase', marginBottom: 4 }}>
              Details & Description
            </div>
            <div style={{ fontWeight: 600, color: '#0f172a', fontSize: 13 }}>{record.title || '-'}</div>
            {record.subtitle && <div style={{ fontSize: 12, color: '#475569', marginTop: 2 }}>{record.subtitle}</div>}
          </Col>
          <Col xs={24} sm={12} md={8}>
            <div style={{ fontSize: 11, fontWeight: 700, color: '#64748b', textTransform: 'uppercase', marginBottom: 4 }}>
              Date & Time
            </div>
            <div style={{ fontWeight: 600, color: '#0f172a', fontSize: 13 }}>
              {d && d.isValid() ? d.format('DD MMM YYYY, hh:mm A') : '-'}
            </div>
            <div style={{ fontSize: 12, color: '#64748b', marginTop: 2 }}>{info.meaning}</div>
          </Col>
          <Col xs={24} sm={12} md={8}>
            <div style={{ fontSize: 11, fontWeight: 700, color: '#64748b', textTransform: 'uppercase', marginBottom: 4 }}>
              Reference & Actions
            </div>
            <div style={{ fontWeight: 600, color: '#0f172a', fontSize: 13, marginBottom: 8 }}>{record.uid}</div>
            <Space size={8} wrap>
              <Button
                type="primary"
                size="small"
                icon={<EditOutlined />}
                style={{ borderRadius: 6, fontWeight: 600 }}
                onClick={() => handleOpenWithdrawalUpdateModal(record.rawRecord || record)}
              >
                Update
              </Button>
              <Button
                size="small"
                icon={<EyeOutlined />}
                style={{ borderRadius: 6 }}
                onClick={() => setSelectedWithdrawalDetail(record.rawRecord || record)}
              >
                View
              </Button>
            </Space>
          </Col>
        </Row>
      </div>
    );
  };

  const walletTableColumns = [
    {
      title: 'Reference / ID',
      key: 'uid',
      render: (_, record) => (
        <div>
          <div style={{ fontWeight: 600, color: '#0f172a', fontSize: '13.5px' }}>
            {record.uid}
          </div>
          <div style={{ marginTop: 3 }}>
            <Tag color="red" style={{ borderRadius: 10, fontSize: 11, padding: '1px 8px', fontWeight: 600 }}>
              <TrendingDown size={11} style={{ marginRight: 4, display: 'inline', verticalAlign: '-1px' }} /> Withdrawal
            </Tag>
          </div>
        </div>
      ),
    },
    {
      title: 'Details & Description',
      key: 'description',
      responsive: ['lg'],
      render: (_, record) => (
        <div>
          <div style={{ fontWeight: 600, color: '#1e293b', fontSize: '13px' }}>
            {record.title}
          </div>
          <div style={{ fontSize: '12px', color: '#64748b', marginTop: 2 }}>
            {record.subtitle}
          </div>
        </div>
      ),
    },
    {
      title: 'Date & Time',
      key: 'date',
      responsive: ['md'],
      sorter: (a, b) => (new Date(a.date).getTime() || 0) - (new Date(b.date).getTime() || 0),
      render: (_, record) => {
        const d = record.date ? dayjs(record.date) : null;
        return d && d.isValid() ? (
          <div>
            <div style={{ fontWeight: 600, color: '#0f172a', fontSize: '12.5px' }}>
              {d.format('DD MMM YYYY')}
            </div>
            <div style={{ fontSize: '11px', color: '#64748b' }}>
              {d.format('hh:mm A')}
            </div>
          </div>
        ) : <span style={{ color: '#94a3b8' }}>-</span>;
      },
    },
    {
      title: 'Amount',
      key: 'amount',
      sorter: (a, b) => a.amount - b.amount,
      render: (_, record) => (
        <div>
          <div
            style={{
              fontWeight: 700,
              fontSize: '15px',
              color: '#dc2626',
            }}
          >
            -${Number(record.amount).toFixed(2)}
          </div>
          <div style={{ fontSize: '11px', color: '#94a3b8' }}>
            Debit / Payout
          </div>
        </div>
      ),
    },
    {
      title: (
        <span>
          Status{' '}
          <AntTooltip title="Hover on any status badge or click Status Meanings above for details">
            <InfoCircleOutlined style={{ color: '#94a3b8', fontSize: 12, marginLeft: 2 }} />
          </AntTooltip>
        </span>
      ),
      key: 'status',
      render: (_, record) => {
        const info = getWithdrawalStatusInfo(record.status || record.statusLabel);
        return (
          <AntTooltip title={<span><strong>{info.title}:</strong> {info.meaning}</span>} placement="top">
            <Tag color={info.color} icon={info.icon} style={{ borderRadius: 12, padding: '2px 10px', fontWeight: 600, cursor: 'pointer' }}>
              {info.label}
            </Tag>
          </AntTooltip>
        );
      },
    },
    {
      title: 'Action',
      key: 'action',
      align: 'center',
      responsive: ['sm'],
      render: (_, record) => (
        <Space size={6}>
          <Button
            type="primary"
            size="small"
            icon={<EditOutlined />}
            style={{
              borderRadius: '6px',
              fontWeight: 600,
            }}
            onClick={() => handleOpenWithdrawalUpdateModal(record.rawRecord || record)}
          >
            Update
          </Button>
          <Button
            size="small"
            icon={<EyeOutlined />}
            style={{
              borderRadius: '6px',
            }}
            onClick={() => {
              setSelectedWithdrawalDetail(record.rawRecord || record);
            }}
          >
            View
          </Button>
        </Space>
      ),
    },
  ];

  useEffect(() => {
    const loadRider = async () => {
      if (!riderIdNumber) return;
      setLoading(true);
      try {
        const res = await getRiderById(riderIdNumber);
        if (res?.success && res?.data) {
          setRiderData(res.data);
        } else {
          message.error(res?.message || 'Failed to fetch rider data');
        }
      } catch (error) {
        message.error('Error fetching rider data');
        console.error(error);
      } finally {
        setLoading(false);
      }
    };
    loadRider();
  }, [riderIdNumber]);

  // Order status helper
  const getRiderOrderStatus = (status) => {
    if (status === null || status === undefined) {
      return { text: 'Pending', color: 'orange' };
    }
    switch (Number(status)) {
      case 0: return { text: 'Pending', color: 'orange' };
      case 1: return { text: 'Confirmed', color: 'blue' };
      case 2: return { text: 'Delivery Assigned', color: 'purple' };
      case 3: return { text: 'Order Rejected', color: 'red' };
      case 4: return { text: 'Order Delivered', color: 'green' };
      case 5: return { text: 'Order Rejected', color: 'red' };
      default: return { text: 'Pending', color: 'orange' };
    }
  };

  // Analytics & Orders Calculation Memo
  const riderAnalyticsMetrics = React.useMemo(() => {
    const rawOrders = Array.isArray(riderData?.orders) ? riderData.orders : [];

    // 1. Filter orders by selected date range
    const filteredOrders = rawOrders.filter(o => {
      const dateVal = o.order_date || o.created_at;
      if (!selectedStart || !selectedEnd) return true;
      if (!dateVal) return true;
      const orderDate = dayjs(dateVal);
      return (orderDate.isAfter(selectedStart.startOf('day')) || orderDate.isSame(selectedStart.startOf('day'))) &&
             (orderDate.isBefore(selectedEnd.endOf('day')) || orderDate.isSame(selectedEnd.endOf('day')));
    });

    let totalDeliveredRiderShare = 0; // Net earnings for delivered orders
    let pendingRiderShare = 0;          // Pending earnings for active orders
    let grossTotalOrderPrice = 0;       // Gross customer total

    let deliveredCount = 0;
    let pendingCount = 0;
    let confirmedCount = 0;
    let pickedUpCount = 0;
    let rejectedCount = 0;

    const dailyMap = {};

    filteredOrders.forEach(o => {
      const { overallAmt, totalRiderShare } = computeOrderFinancials(o);
      const status = o.order_status === null || o.order_status === undefined ? 0 : Number(o.order_status);
      const dateVal = o.order_date || o.created_at;
      const dateKey = dateVal ? dayjs(dateVal).format('MMM DD') : 'Other';

      if (!dailyMap[dateKey]) {
        dailyMap[dateKey] = { label: dateKey, deliveredEarnings: 0, pendingEarnings: 0, grossTotal: 0, orders: 0 };
      }
      dailyMap[dateKey].orders += 1;
      dailyMap[dateKey].grossTotal += overallAmt;
      grossTotalOrderPrice += overallAmt;

      if (status === 4) {
        // Delivered
        totalDeliveredRiderShare += totalRiderShare;
        deliveredCount++;
        dailyMap[dateKey].deliveredEarnings += totalRiderShare;
      } else if (status === 3 || status === 5) {
        // Rejected
        rejectedCount++;
      } else {
        // Pending / Processing / Assigned
        pendingRiderShare += totalRiderShare;
        dailyMap[dateKey].pendingEarnings += totalRiderShare;
        if (status === 1) confirmedCount++;
        else pendingCount++;
      }
    });

    // 2. Filter & Sort Table Orders strictly DESC (newest first)
    const tableOrders = filteredOrders.filter(order => {
      const { totalRiderShare } = computeOrderFinancials(order);
      const status = order.order_status === null || order.order_status === undefined ? 0 : Number(order.order_status);

      // Status filter
      if (orderStatusFilter !== 'all' && status !== Number(orderStatusFilter)) {
        return false;
      }

      // Revenue/Earnings type filter
      if (orderTypeFilter === 'delivered' && status !== 4) return false;
      if (orderTypeFilter === 'pending' && (status === 4 || status === 5)) return false;
      if (orderTypeFilter === 'zero_share' && totalRiderShare > 0) return false;
      if (orderTypeFilter === 'rejected' && status !== 5) return false;

      // Search query filter
      if (orderSearch.trim()) {
        const query = orderSearch.toLowerCase().trim();
        const uid = (order.order_uid || '').toLowerCase();
        const idStr = String(order.id || '');
        const custName = [order.customer?.firstname, order.customer?.lastname].filter(Boolean).join(' ').toLowerCase();
        const custEmail = (order.customer?.email || '').toLowerCase();
        const custPhone = (order.customer?.phonenumber || '').toLowerCase();
        const addr = (typeof order.customer?.address === 'string' ? order.customer.address : (typeof order.address === 'string' ? order.address : order.address?.address || '')).toLowerCase();
        const prodNames = (order.products || []).map(p => (p.product_name || '').toLowerCase()).join(' ');

        const matches = uid.includes(query) ||
                        idStr.includes(query) ||
                        custName.includes(query) ||
                        custEmail.includes(query) ||
                        custPhone.includes(query) ||
                        addr.includes(query) ||
                        prodNames.includes(query);
        if (!matches) return false;
      }

      return true;
    });

    // Sort DESC (newest orders at the top)
    tableOrders.sort((a, b) => {
      const dateA = a.order_date || a.created_at;
      const dateB = b.order_date || b.created_at;
      const timeA = dateA ? new Date(dateA).getTime() : Number(a.id || 0);
      const timeB = dateB ? new Date(dateB).getTime() : Number(b.id || 0);
      return timeB - timeA;
    });

    const totalOrdersCount = filteredOrders.length;
    const avgEarningsPerOrder = deliveredCount > 0 ? (totalDeliveredRiderShare / deliveredCount) : 0;
    const chartTrendData = Object.values(dailyMap);

    const statusDistribution = [
      { name: 'Delivered Earnings', value: totalDeliveredRiderShare, color: '#52c41a' },
      { name: 'Pending Earnings', value: pendingRiderShare, color: '#faad14' },
    ].filter(item => item.value > 0);

    return {
      filteredOrders,
      tableOrders,
      totalOrdersCount,
      grossTotalOrderPrice,
      totalDeliveredRiderShare,
      pendingRiderShare,
      deliveredCount,
      pendingCount: pendingCount + confirmedCount + pickedUpCount,
      rejectedCount,
      avgEarningsPerOrder,
      chartTrendData,
      statusDistribution
    };
  }, [riderData?.orders, selectedStart, selectedEnd, orderSearch, orderStatusFilter, orderTypeFilter]);

  // Expanded row showing all extra order columns when user clicks the '+' button
  const renderExpandedRiderOrderRow = (record) => {
    const cust = record.customer || {};
    const custName = [cust.firstname, cust.lastname].filter(Boolean).join(' ') || record.firstname || 'Customer';
    const phone = cust.phonenumber || record.phonenumber;
    const email = cust.email || record.email;
    const addrText = typeof cust.address === 'string'
      ? cust.address
      : (typeof record.address === 'string' ? record.address : record.address?.address);
    const prods = Array.isArray(record.products) ? record.products : [];
    const { itemsPrice, delCharge, fastDelCharge, tipAmt, tipPct, overallAmt, totalRiderShare } = computeOrderFinancials(record);
    const dateVal = record.order_date || record.created_at;
    const s = getRiderOrderStatus(record.order_status);

    return (
      <div style={{ background: '#f8fafc', padding: '14px 16px', borderRadius: 10, border: '1px solid #e2e8f0' }}>
        <Row gutter={[16, 14]}>
          {/* Extra Column Group 1: Full Customer & Delivery Address */}
          <Col xs={24} md={8}>
            <div style={{ background: '#ffffff', padding: 12, borderRadius: 8, border: '1px solid #e2e8f0', height: '100%' }}>
              <div style={{ fontSize: 11.5, fontWeight: 700, color: '#0284c7', textTransform: 'uppercase', marginBottom: 6 }}>
                Customer & Delivery Address
              </div>
              <div style={{ fontWeight: 700, color: '#0f172a', fontSize: 13.5 }}>{custName}</div>
              {(phone || email) && (
                <div style={{ fontSize: 12, color: '#475569', marginTop: 4 }}>
                  {phone && <div>📞 {phone}</div>}
                  {email && <div style={{ wordBreak: 'break-all' }}>✉️ {email}</div>}
                </div>
              )}
              <div style={{ fontSize: 12, color: '#334155', marginTop: 6, background: '#f1f5f9', padding: '6px 8px', borderRadius: 6 }}>
                📍 {addrText || 'No delivery address provided'}
              </div>
            </div>
          </Col>

          {/* Extra Column Group 2: Items, Products & Quantity */}
          <Col xs={24} md={8}>
            <div style={{ background: '#ffffff', padding: 12, borderRadius: 8, border: '1px solid #e2e8f0', height: '100%' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                <span style={{ fontSize: 11.5, fontWeight: 700, color: '#d97706', textTransform: 'uppercase' }}>
                  Items & Products
                </span>
                <Tag color="blue" style={{ margin: 0, fontWeight: 700, fontSize: 11 }}>
                  Qty: {record.total_quantity || 0}
                </Tag>
              </div>
              {prods.length > 0 ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6, maxHeight: 160, overflowY: 'auto' }}>
                  {prods.map((p, idx) => (
                    <div key={idx} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, fontSize: 12, borderBottom: '1px dashed #f1f5f9', paddingBottom: 4 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6, minWidth: 0 }}>
                        {p.product_image ? (
                          <img src={p.product_image} alt="Prod" style={{ width: 26, height: 26, borderRadius: 4, objectFit: 'cover', flexShrink: 0 }} />
                        ) : (
                          <Package size={16} color="#0284c7" style={{ flexShrink: 0 }} />
                        )}
                        <span style={{ fontWeight: 600, color: '#1e293b', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {p.product_name}
                        </span>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0 }}>
                        <Tag color="blue" style={{ fontSize: 10, padding: '0 4px', margin: 0 }}>x{p.product_quantity}</Tag>
                        <span style={{ color: '#0f172a', fontWeight: 600 }}>${Number(p.single_item_price || 0).toFixed(2)}</span>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div style={{ color: '#94a3b8', fontSize: 12 }}>No product items recorded</div>
              )}
            </div>
          </Col>

          {/* Extra Column Group 3: Financials, Order Date & Actions */}
          <Col xs={24} md={8}>
            <div style={{ background: '#ffffff', padding: 12, borderRadius: 8, border: '1px solid #e2e8f0', height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                  <span style={{ fontSize: 11.5, fontWeight: 700, color: '#088b46', textTransform: 'uppercase' }}>
                    Order Breakdown & Date
                  </span>
                  <Tag color={s.color} style={{ margin: 0, fontWeight: 600, fontSize: 11 }}>{s.text}</Tag>
                </div>

                <div style={{ fontSize: 12, display: 'flex', flexDirection: 'column', gap: 4 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span style={{ color: '#64748b' }}>Items Price:</span>
                    <strong>${Number(itemsPrice || 0).toFixed(2)}</strong>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span style={{ color: '#64748b' }}>Delivery Fee:</span>
                    <span>${Number(delCharge || 0).toFixed(2)}</span>
                  </div>
                  {Number(fastDelCharge || 0) > 0 && (
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <span style={{ color: '#64748b' }}>Fast Delivery Fee:</span>
                      <span>${Number(fastDelCharge || 0).toFixed(2)}</span>
                    </div>
                  )}
                  {Number(tipAmt || 0) > 0 && (
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <span style={{ color: '#64748b' }}>Customer Tip {tipPct > 0 ? `(${tipPct}%)` : ''}:</span>
                      <span style={{ color: '#d97706', fontWeight: 600 }}>+${Number(tipAmt || 0).toFixed(2)}</span>
                    </div>
                  )}
                  <div style={{ display: 'flex', justifyContent: 'space-between', borderTop: '1px dashed #e2e8f0', paddingTop: 4, marginTop: 2 }}>
                    <span style={{ fontWeight: 600, color: '#0f172a' }}>Overall Order Amount:</span>
                    <strong style={{ color: '#0f172a' }}>${Number(overallAmt || 0).toFixed(2)}</strong>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span style={{ fontWeight: 700, color: '#088b46' }}>Total Rider Share:</span>
                    <strong style={{ color: '#088b46', fontSize: 13.5 }}>${Number(totalRiderShare || 0).toFixed(2)}</strong>
                  </div>
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 10, paddingTop: 8, borderTop: '1px solid #f1f5f9' }}>
                <span style={{ fontSize: 11.5, color: '#64748b' }}>
                  🕒 {dateVal ? dayjs(dateVal).format('DD MMM YYYY, hh:mm A') : '-'}
                </span>
                <Button
                  type="primary"
                  size="small"
                  icon={<EyeOutlined />}
                  style={{ borderRadius: 6, background: '#088b46', border: 'none', fontWeight: 600 }}
                  onClick={() => setSelectedRiderOrder(record)}
                >
                  Full Details
                </Button>
              </div>
            </div>
          </Col>
        </Row>
      </div>
    );
  };

  // Unified Rider Orders Table Columns (compact to fit cleanly without horizontal scroll; extra columns open via '+' button)
  const riderOrderColumns = [
    {
      title: 'Order ID',
      key: 'order_id',
      render: (_, record) => {
        const prodsCount = (record.products || []).length;
        return (
          <div>
            <div style={{ fontWeight: 600, color: '#0f172a', fontSize: '13px', wordBreak: 'break-word' }}>
              {record.order_uid || record.id || '-'}
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap', marginTop: 2 }}>
              {record.id && (
                <span style={{ fontSize: '11px', color: '#64748b', fontWeight: 500 }}>
                  ID: #{record.id}
                </span>
              )}
              {prodsCount > 0 && (
                <Tag color="blue" style={{ fontSize: '10px', padding: '0 5px', margin: 0, lineHeight: '16px' }}>
                  {prodsCount} {prodsCount === 1 ? 'Item' : 'Items'} • Qty {record.total_quantity || 0}
                </Tag>
              )}
            </div>
          </div>
        );
      },
    },
    {
      title: 'Customer',
      key: 'customer',
      responsive: ['sm'],
      render: (_, record) => {
        const cust = record.customer || {};
        const custName = [cust.firstname, cust.lastname].filter(Boolean).join(' ') || record.firstname || 'Customer';
        const phone = cust.phonenumber || record.phonenumber;

        return (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
            <div style={{ fontWeight: 600, color: '#0f172a', fontSize: '13px' }}>
              {custName}
            </div>
            {phone && (
              <div style={{ fontSize: '11.5px', color: '#64748b' }}>
                📞 {phone}
              </div>
            )}
          </div>
        );
      },
    },
    {
      title: 'Rider Share',
      key: 'rider_share',
      align: 'right',
      sorter: (a, b) => computeOrderFinancials(a).totalRiderShare - computeOrderFinancials(b).totalRiderShare,
      render: (_, record) => {
        const { totalRiderShare, delCharge, fastDelCharge, tipAmt, tipPct } = computeOrderFinancials(record);
        return (
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 2 }}>
            <strong style={{ color: record.order_status === 4 ? '#16a34a' : (record.order_status === 3 || record.order_status === 5) ? '#dc2626' : '#d97706', fontSize: '14.5px' }}>
              ${totalRiderShare.toFixed(2)}
            </strong>
            <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap', justifyContent: 'flex-end', marginTop: 2 }}>
              {delCharge > 0 && (
                <Tag color="cyan" style={{ fontSize: '10px', padding: '0 4px', margin: 0, fontWeight: 600 }}>
                  Del: ${delCharge.toFixed(2)}
                </Tag>
              )}
              {fastDelCharge > 0 && (
                <Tag color="purple" style={{ fontSize: '10px', padding: '0 4px', margin: 0, fontWeight: 600 }}>
                  ⚡ Fast: ${fastDelCharge.toFixed(2)}
                </Tag>
              )}
              {tipAmt > 0 && (
                <Tag color="gold" style={{ fontSize: '10px', padding: '0 4px', margin: 0, fontWeight: 600 }}>
                  🎁 Tip: ${tipAmt.toFixed(2)} {tipPct > 0 ? `(${tipPct}%)` : ''}
                </Tag>
              )}
            </div>
          </div>
        );
      },
    },
    {
      title: 'Status',
      dataIndex: 'order_status',
      key: 'order_status',
      render: (statusVal) => {
        const s = getRiderOrderStatus(statusVal);
        return <Tag color={s.color} style={{ borderRadius: '12px', padding: '2px 8px', fontWeight: 600, margin: 0 }}>{s.text}</Tag>;
      },
    },
    {
      title: 'Order Date',
      key: 'order_date',
      responsive: ['lg'],
      sorter: (a, b) => {
        const dateA = a.order_date || a.created_at;
        const dateB = b.order_date || b.created_at;
        return (new Date(dateA).getTime() || 0) - (new Date(dateB).getTime() || 0);
      },
      render: (_, record) => {
        const dateVal = record.order_date || record.created_at;
        return dateVal ? (
          <div>
            <div style={{ fontWeight: 600, color: '#0f172a', fontSize: '12px' }}>
              {dayjs(dateVal).format('DD MMM YYYY')}
            </div>
            <div style={{ fontSize: '11px', color: '#64748b' }}>
              {dayjs(dateVal).format('hh:mm A')}
            </div>
          </div>
        ) : '-';
      },
    },
    {
      title: 'Action',
      key: 'action',
      align: 'center',
      responsive: ['md'],
      render: (_, record) => (
        <Button
          type="primary"
          size="small"
          icon={<EyeOutlined />}
          style={{ borderRadius: '6px', background: '#088b46', border: 'none' }}
          onClick={(e) => {
            e.stopPropagation();
            setSelectedRiderOrder(record);
          }}
        >
          View
        </Button>
      ),
    },
  ];

  // Document Verification columns
  const documentColumns = [
    {
      title: 'Document Name',
      dataIndex: 'name',
      key: 'name',
      render: (text) => <span style={{ fontWeight: 600, color: '#0f172a' }}>{text}</span>,
    },
    {
      title: 'Status',
      dataIndex: 'status',
      key: 'status',
      render: (status) => (
        <Badge
          status={status === 'Uploaded' ? 'success' : 'warning'}
          text={<span style={{ fontWeight: 600, color: status === 'Uploaded' ? '#16a34a' : '#d97706' }}>{status}</span>}
        />
      ),
    },
    {
      title: 'Action / Preview',
      key: 'action',
      align: 'right',
      render: (_, record) => (
        record.url ? (
          <Image
            src={record.url}
            alt={record.name}
            style={{ width: 44, height: 32, objectFit: 'cover', borderRadius: 4, cursor: 'pointer', border: '1px solid #e2e8f0' }}
            preview={{ zIndex: 3000 }}
          />
        ) : (
          <span style={{ fontSize: 12, color: '#94a3b8' }}>Not Uploaded</span>
        )
      ),
    },
  ];

  if (loading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '60vh' }}>
        <Spin size="large" tip="Loading Rider Details..." />
      </div>
    );
  }

  const riderName = `${riderData?.firstname || ''} ${riderData?.lastname || ''}`.trim() || 'Rider';

  return (
    <div style={{ backgroundColor: '#f0f2f5', padding: '16px 24px', minHeight: '100vh' }}>
      {/* Header Hero Card */}
      <Card bodyStyle={{ padding: 16 }} style={{ borderRadius: 8, marginBottom: 16 }}>
        <Row align="middle" justify="space-between" gutter={[16, 16]}>
          <Col xs={24} md={16}>
            <div className="d-flex align-items-center flex-wrap gap-3">
              <div
                className="d-flex align-items-center justify-content-center"
                style={{
                  width: '68px',
                  height: '68px',
                  backgroundColor: THEME.primary,
                  borderRadius: '12px',
                  color: 'white',
                  fontSize: '22px',
                  fontWeight: 'bold',
                  overflow: 'hidden',
                  boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
                  flexShrink: 0,
                }}
              >
                {riderData?.profile_pic ? (
                  <img src={riderData.profile_pic} alt="Rider Profile" style={{ width: '68px', height: '68px', objectFit: 'cover' }} />
                ) : (
                  <span>{riderData?.firstname?.[0]?.toUpperCase() || 'R'}</span>
                )}
              </div>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                  <h3 className="mb-0" style={{ fontWeight: 700, color: '#0f172a' }}>{riderName}</h3>
                  {riderData?.username && (
                    <Tag color="cyan" style={{ borderRadius: 6, fontWeight: 600 }}>@{riderData.username}</Tag>
                  )}
                  {(riderData?.custom_id || riderData?.rider_id) && (
                    <Tag color="blue" style={{ borderRadius: 6, fontWeight: 600 }}>
                      Rider ID: {riderData?.custom_id || riderData?.rider_id}
                    </Tag>
                  )}
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 14, flexWrap: 'wrap', fontSize: 12, color: '#475569', marginTop: 4 }}>
                  {riderData?.phonenumber && <span>📞 {formatPhone(riderData.phonenumber, riderData.prefix)}</span>}
                  {riderData?.email && <span>✉️ {riderData.email}</span>}
                  {riderData?.license_number && <span>🪪 License: <strong>{riderData.license_number}</strong></span>}
                  {riderData?.vehicle_registration_number && <span>🛵 Vehicle Reg: <strong>{riderData.vehicle_registration_number}</strong></span>}
                </div>
              </div>
            </div>
          </Col>
          <Col xs={24} md={8} style={{ textAlign: 'right' }}>
            <Space direction="vertical" align="end" size={6}>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', justifyContent: 'flex-end' }}>
                <Badge
                  status={riderData?.is_verified === 1 ? 'success' : 'warning'}
                  text={<span style={{ fontWeight: 600 }}>{riderData?.is_verified === 1 ? 'Verified Rider' : 'Pending Verification'}</span>}
                />
                <Badge
                  status={riderData?.status === 1 ? 'processing' : 'default'}
                  text={<span style={{ fontWeight: 600 }}>{riderData?.status === 1 ? 'Active' : 'Inactive'}</span>}
                />
                <Badge
                  status={Number(riderData?.payment_transaction_status) === 1 ? 'error' : 'success'}
                  text={
                    <span style={{ fontWeight: 600, color: Number(riderData?.payment_transaction_status) === 1 ? '#dc2626' : '#16a34a' }}>
                      {Number(riderData?.payment_transaction_status) === 1 ? 'Tx Blocked' : 'Tx Working'}
                    </span>
                  }
                />
              </div>
              {Number(riderData?.payment_transaction_status) === 1 && (riderData?.payment_block_remark || riderData?.payment_transaction_remark) && (
                <div style={{ fontSize: 11.5, color: '#dc2626', maxWidth: 320, textAlign: 'right' }}>
                  <strong>Tx Blocked:</strong> {riderData.payment_block_remark || riderData.payment_transaction_remark}
                </div>
              )}
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 4 }}>
                <Button
                  size="small"
                  danger={Number(riderData?.payment_transaction_status) !== 1}
                  icon={Number(riderData?.payment_transaction_status) === 1 ? <CheckCircleOutlined /> : <StopOutlined />}
                  style={{
                    borderRadius: 6,
                    fontWeight: 600,
                    backgroundColor: Number(riderData?.payment_transaction_status) === 1 ? '#16a34a' : '#fff1f2',
                    color: Number(riderData?.payment_transaction_status) === 1 ? '#ffffff' : '#e11d48',
                    borderColor: Number(riderData?.payment_transaction_status) === 1 ? '#16a34a' : '#fecdd3',
                  }}
                  onClick={() => (Number(riderData?.payment_transaction_status) === 1 ? setTxUnblockModalVisible(true) : setTxBlockModalVisible(true))}
                >
                  {Number(riderData?.payment_transaction_status) === 1 ? 'Unblock Transactions' : 'Block Transactions'}
                </Button>
              </div>
            </Space>
          </Col>
        </Row>
      </Card>

      {/* Main Tabs Container */}
      <div>
        <Tabs activeKey={activeTab} onChange={setActiveTab} tabBarStyle={{ backgroundColor: 'white', paddingLeft: 16, borderRadius: '8px 8px 0 0', margin: 0 }} size="large">
          
          {/* Default Active Tab: All Orders & Delivery Analytics */}
          <TabPane tab={<span><ShoppingCart size={16} /> All Orders & Delivery Analytics ({riderData?.orders?.length || 0})</span>} key="5">
            {/* Filter Header & Controls */}
            <Card bodyStyle={{ padding: '16px 20px' }} style={{ borderRadius: '0 0 8px 8px', marginBottom: 16 }}>
              <div className="d-flex align-items-center justify-content-between flex-md-row flex-column gap-3 mb-3">
                <div>
                  <h4 className="mb-0" style={{ fontWeight: 700, color: '#0f172a' }}>Delivery Orders & Earnings Analytics</h4>
                  <p className="text-muted mb-0" style={{ fontSize: 12 }}>
                    Real-time delivery earnings, pending payouts, order status, and complete order history.
                  </p>
                </div>
                <div className="d-flex align-items-center" style={{ gap: 12 }}>
                  <DateRangeSelector
                    preset={datePreset}
                    start={tempStart}
                    end={tempEnd}
                    onChange={({ preset, start, end }) => {
                      setDatePreset(preset);
                      setTempStart(start);
                      setTempEnd(end);
                      setSelectedStart(start);
                      setSelectedEnd(end);
                    }}
                  />
                </div>
              </div>

              {/* Filter Controls Bar */}
              <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'center' }}>
                <Input
                  prefix={<SearchOutlined style={{ color: '#94a3b8' }} />}
                  placeholder="Search order UID, customer, phone, address, product..."
                  value={orderSearch}
                  onChange={(e) => setOrderSearch(e.target.value)}
                  allowClear
                  style={{ width: 300, borderRadius: 8 }}
                />

                <Select
                  value={orderStatusFilter}
                  onChange={setOrderStatusFilter}
                  style={{ width: 170 }}
                >
                  <Select.Option value="all">All Order Statuses</Select.Option>
                  <Select.Option value="4">Delivered</Select.Option>
                  <Select.Option value="0">Pending</Select.Option>
                  <Select.Option value="1">Confirmed</Select.Option>
                  <Select.Option value="2">Delivery Assigned</Select.Option>
                  <Select.Option value="3">Order Picked Up</Select.Option>
                  <Select.Option value="5">Rejected</Select.Option>
                </Select>

                <Select
                  value={orderTypeFilter}
                  onChange={setOrderTypeFilter}
                  style={{ width: 190 }}
                >
                  <Select.Option value="all">All Earnings Types</Select.Option>
                  <Select.Option value="delivered">Delivered Earnings Only</Select.Option>
                  <Select.Option value="pending">Pending Payout Only</Select.Option>
                  <Select.Option value="zero_share">Zero Share Orders</Select.Option>
                  <Select.Option value="rejected">Rejected Orders Only</Select.Option>
                </Select>

                {(orderSearch || orderStatusFilter !== 'all' || orderTypeFilter !== 'all') && (
                  <Button
                    onClick={() => {
                      setOrderSearch('');
                      setOrderStatusFilter('all');
                      setOrderTypeFilter('all');
                    }}
                  >
                    Reset Filters
                  </Button>
                )}

                <div style={{ fontSize: 13, color: '#64748b', marginLeft: 'auto' }}>
                  Showing <strong>{riderAnalyticsMetrics?.tableOrders?.length || 0}</strong> of {riderData?.orders?.length || 0} orders
                </div>
              </div>
            </Card>

            {/* Financial Stat Cards Grid */}
            <div
              className="mb-4"
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))',
                gap: 16,
              }}
            >
              <Card bodyStyle={{ padding: 16 }} style={{ borderRadius: 8, height: '100%', borderLeft: `4px solid ${THEME.primary}` }}>
                <div style={{ fontSize: 12, color: '#64748b', fontWeight: 600 }}>Net Rider Earnings</div>
                <div style={{ fontSize: 20, fontWeight: 700, color: '#088b46', marginTop: 4 }}>
                  ${(riderAnalyticsMetrics?.totalDeliveredRiderShare || 0).toFixed(2)}
                </div>
                <div style={{ fontSize: 11, color: '#16a34a', marginTop: 4 }}>
                  {riderAnalyticsMetrics?.deliveredCount || 0} Delivered Orders
                </div>
              </Card>

              <Card bodyStyle={{ padding: 16 }} style={{ borderRadius: 8, height: '100%', borderLeft: '4px solid #faad14' }}>
                <div style={{ fontSize: 12, color: '#d97706', fontWeight: 600 }}>Pending Rider Payout</div>
                <div style={{ fontSize: 20, fontWeight: 700, color: '#d97706', marginTop: 4 }}>
                  ${(riderAnalyticsMetrics?.pendingRiderShare || 0).toFixed(2)}
                </div>
                <div style={{ fontSize: 11, color: '#d97706', marginTop: 4 }}>
                  {riderAnalyticsMetrics?.pendingCount || 0} Pending Orders
                </div>
              </Card>

              <Card bodyStyle={{ padding: 16 }} style={{ borderRadius: 8, height: '100%', borderLeft: '4px solid #7c3aed' }}>
                <div style={{ fontSize: 12, color: '#7c3aed', fontWeight: 600 }}>Avg Earnings / Order</div>
                <div style={{ fontSize: 20, fontWeight: 700, color: '#7c3aed', marginTop: 4 }}>
                  ${(riderAnalyticsMetrics?.avgEarningsPerOrder || 0).toFixed(2)}
                </div>
                <div style={{ fontSize: 11, color: '#7c3aed', marginTop: 4 }}>
                  Per Delivered Order
                </div>
              </Card>

              <Card bodyStyle={{ padding: 16 }} style={{ borderRadius: 8, height: '100%', borderLeft: '4px solid #52c41a' }}>
                <div style={{ fontSize: 12, color: '#16a34a', fontWeight: 600 }}>Completed Deliveries</div>
                <div style={{ fontSize: 20, fontWeight: 700, color: '#16a34a', marginTop: 4 }}>
                  {riderAnalyticsMetrics?.deliveredCount || 0}
                </div>
                <div style={{ fontSize: 11, color: '#16a34a', marginTop: 4 }}>
                  Successfully Delivered
                </div>
              </Card>

              <Card bodyStyle={{ padding: 16 }} style={{ borderRadius: 8, height: '100%', borderLeft: '4px solid #f5222d' }}>
                <div style={{ fontSize: 12, color: '#dc2626', fontWeight: 600 }}>Rejected Orders</div>
                <div style={{ fontSize: 20, fontWeight: 700, color: '#dc2626', marginTop: 4 }}>
                  {riderAnalyticsMetrics?.rejectedCount || 0}
                </div>
                <div style={{ fontSize: 11, color: '#dc2626', marginTop: 4 }}>
                  Cancelled Deliveries
                </div>
              </Card>
            </div>

            {/* Analytics Charts */}
            <Row gutter={[16, 16]} className="mb-4">
              <Col xs={24} lg={14}>
                <Card title="Rider Earnings & Pending Trend" className="h-100">
                  <ResponsiveContainer width="100%" height={320}>
                    <AreaChart data={riderAnalyticsMetrics?.chartTrendData || []}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="label" />
                      <YAxis />
                      <Tooltip formatter={(value) => `$${Number(value).toFixed(2)}`} />
                      <Legend />
                      <Area type="monotone" dataKey="deliveredEarnings" name="Delivered Rider Share" stroke="#52c41a" fill="#52c41a" fillOpacity={0.2} />
                      <Area type="monotone" dataKey="pendingEarnings" name="Pending Rider Share" stroke="#faad14" fill="#faad14" fillOpacity={0.2} />
                    </AreaChart>
                  </ResponsiveContainer>
                </Card>
              </Col>

              <Col xs={24} lg={10}>
                <Card title="Earnings Breakdown" className="h-100">
                  <ResponsiveContainer width="100%" height={320}>
                    <PieChart>
                      <Pie
                        data={riderAnalyticsMetrics?.statusDistribution?.length > 0 ? riderAnalyticsMetrics.statusDistribution : [{ name: 'No Earnings', value: 1, color: '#e2e8f0' }]}
                        cx="50%"
                        cy="50%"
                        outerRadius={90}
                        dataKey="value"
                        label={({ name, value }) => `${name}: $${Number(value).toFixed(2)}`}
                      >
                        {(riderAnalyticsMetrics?.statusDistribution || []).map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip formatter={(val) => `$${Number(val).toFixed(2)}`} />
                      <Legend />
                    </PieChart>
                  </ResponsiveContainer>
                </Card>
              </Col>
            </Row>

            {/* Unified Orders Table (Zero horizontal scroll; click '+' for extra columns) */}
            <Card title="Delivery History, Earnings & Order Breakdown" style={{ borderRadius: 8, marginBottom: 16 }}>
              <Table
                columns={riderOrderColumns}
                dataSource={riderAnalyticsMetrics?.tableOrders || []}
                rowKey={(record) => record.id || record.order_uid}
                expandable={{
                  expandedRowRender: renderExpandedRiderOrderRow,
                  rowExpandable: () => true,
                  columnWidth: 44,
                  expandIcon: renderPlusExpandIcon,
                }}
                pagination={{
                  pageSize: 10,
                  showSizeChanger: true,
                  showTotal: (total, range) => `${range[0]}-${range[1]} of ${total} orders`,
                }}
              />
            </Card>
          </TabPane>

          {/* Personal & Vehicle Details Tab */}
          <TabPane tab={<span><User size={16} /> Personal & Vehicle Details</span>} key="2">
            <Row gutter={[16, 16]}>
              <Col xs={24} lg={12}>
                <Card title="Personal Information" className="h-100">
                  <InfoRow
                    icon={<User size={16} />}
                    label="Full Name"
                    value={riderName}
                  />
                  <InfoRow
                    icon={<User size={16} />}
                    label="Username"
                    value={riderData?.username ? `@${riderData.username}` : 'N/A'}
                  />
                  <InfoRow
                    icon={<Mail size={16} />}
                    label="Email Address"
                    value={riderData?.email || 'N/A'}
                  />
                  <InfoRow
                    icon={<Phone size={16} />}
                    label="Phone Number"
                    value={formatPhone(riderData?.phonenumber, riderData?.prefix)}
                  />
                  <InfoRow
                    icon={<FileText size={16} />}
                    label="SIN Code"
                    value={riderData?.sin_code || 'Not Provided'}
                  />
                  <InfoRow
                    icon={<Calendar size={16} />}
                    label="Registration Date"
                    value={riderData?.created_at ? new Date(riderData.created_at).toLocaleDateString() : 'N/A'}
                  />
                </Card>
              </Col>

              <Col xs={24} lg={12}>
                <Card title="Vehicle & License Information" className="h-100">
                  <InfoRow
                    icon={<Car size={16} />}
                    label="Vehicle Registration Number"
                    value={riderData?.vehicle_registration_number || 'Not Registered'}
                  />
                  <InfoRow
                    icon={<FileText size={16} />}
                    label="Driver License Number"
                    value={riderData?.license_number || 'Not Provided'}
                  />
                  <InfoRow
                    icon={<MapPin size={16} />}
                    label="Rider Current Coordinates"
                    value={riderData?.rider_lat && riderData?.rider_lng ? `${riderData.rider_lat}, ${riderData.rider_lng}` : 'Not Provided'}
                  />
                  <InfoRow
                    icon={<ShieldCheck size={16} />}
                    label="Verification Status"
                    value={riderData?.is_verified === 1 ? 'Verified' : 'Pending Verification'}
                  />
                </Card>
              </Col>
            </Row>

            <Row gutter={[16, 16]} className="mt-4">
              <Col xs={24}>
                <Card title="Verification & Legal Documents">
                  <Table
                    columns={documentColumns}
                    dataSource={riderData ? [
                      { key: '1', name: 'Identity Proof', status: riderData?.identity_proof ? 'Uploaded' : 'Pending', url: riderData?.identity_proof || null },
                      { key: '2', name: 'Driver License Image', status: riderData?.rider_license_image ? 'Uploaded' : 'Pending', url: riderData?.rider_license_image || null },
                      { key: '3', name: 'Vehicle Registration Document', status: riderData?.registration_doc ? 'Uploaded' : 'Pending', url: riderData?.registration_doc || null },
                      { key: '4', name: 'Void Cheque', status: riderData?.void_cheque ? 'Uploaded' : 'Pending', url: riderData?.void_cheque || null },
                      { key: '5', name: 'Profile Picture', status: riderData?.profile_pic ? 'Uploaded' : 'Pending', url: riderData?.profile_pic || null },
                    ] : []}
                    pagination={false}
                    size="small"
                  />
                </Card>
              </Col>
            </Row>
          </TabPane>

          {/* Wallet & Transactions Tab (Next to Bank Details) */}
          <TabPane tab={<span><Wallet size={16} /> Wallet & Transactions</span>} key="wallet">
            {/* Header & Quick Refresh */}
            <Card bodyStyle={{ padding: '16px 20px' }} style={{ borderRadius: 8, marginBottom: 16 }}>
              <div className="d-flex align-items-center justify-content-between flex-md-row flex-column gap-3">
                <div>
                  <h4 className="mb-0" style={{ fontWeight: 700, color: '#0f172a' }}>
                    Rider Wallet & Withdrawals
                  </h4>
                  <p className="text-muted mb-0" style={{ fontSize: 12 }}>
                    Real-time rider balance, delivery order earnings credited, and withdrawal payout transaction history.
                  </p>
                </div>
                <div className="d-flex align-items-center" style={{ gap: 10, flexWrap: 'wrap' }}>
                  <Popover
                    content={<StatusGuidePopoverContent />}
                    title={<span style={{ fontWeight: 700 }}><QuestionCircleOutlined /> Withdrawal Status Meanings & Guide</span>}
                    trigger="click"
                    placement="bottomRight"
                  >
                    <Button icon={<QuestionCircleOutlined />} style={{ borderRadius: 6, fontWeight: 500 }}>
                      Status Meanings
                    </Button>
                  </Popover>
                  <Button
                    danger={Number(riderData?.payment_transaction_status) !== 1}
                    icon={Number(riderData?.payment_transaction_status) === 1 ? <CheckCircleOutlined /> : <StopOutlined />}
                    style={{
                      borderRadius: 6,
                      fontWeight: 600,
                      backgroundColor: Number(riderData?.payment_transaction_status) === 1 ? '#16a34a' : '#fff1f2',
                      color: Number(riderData?.payment_transaction_status) === 1 ? '#ffffff' : '#e11d48',
                      borderColor: Number(riderData?.payment_transaction_status) === 1 ? '#16a34a' : '#fecdd3',
                    }}
                    onClick={() => (Number(riderData?.payment_transaction_status) === 1 ? setTxUnblockModalVisible(true) : setTxBlockModalVisible(true))}
                  >
                    {Number(riderData?.payment_transaction_status) === 1 ? 'Unblock Bank Transactions' : 'Block Bank Transactions'}
                  </Button>
                  <Button
                    icon={<ReloadOutlined spin={walletLoading} />}
                    onClick={fetchWalletData}
                    style={{ borderRadius: 6 }}
                  >
                    Refresh Ledger
                  </Button>
                </div>
              </div>
            </Card>

            {Number(riderData?.payment_transaction_status) === 1 && (
              <Alert
                type="error"
                showIcon
                icon={<StopOutlined />}
                style={{ marginBottom: 16, borderRadius: 8, border: '1px solid #fecaca', backgroundColor: '#fef2f2' }}
                message={
                  <div style={{ fontWeight: 700, color: '#991b1b', fontSize: 13.5 }}>
                    Bank Transactions Blocked
                  </div>
                }
                description={
                  <div style={{ color: '#7f1d1d', fontSize: 12 }}>
                    This rider's withdrawal & payout transactions are currently blocked by admin. The rider cannot request new payouts or withdraw wallet earnings into their bank account.
                    {(riderData?.payment_block_remark || riderData?.payment_transaction_remark) && (
                      <div style={{ marginTop: 4, fontWeight: 500 }}>
                        <strong>Reason:</strong> {riderData?.payment_block_remark || riderData?.payment_transaction_remark}
                      </div>
                    )}
                  </div>
                }
              />
            )}

            {/* Financial Summary Metric Cards */}
            <Row gutter={[16, 16]} style={{ marginBottom: 16 }}>
              <Col xs={24} sm={12} xl={6}>
                <Card bodyStyle={{ padding: 16 }} style={{ borderRadius: 8, height: '100%', borderLeft: `4px solid ${THEME.primary}` }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
                    <span style={{ fontSize: 13, color: '#64748b', fontWeight: 600 }}>Available Wallet Balance</span>
                    <div style={{ ...iconWrapperStyle, background: '#088b4618' }}>
                      <Wallet size={18} color="#088b46" />
                    </div>
                  </div>
                  <div style={{ fontSize: 24, fontWeight: 700, color: '#088b46' }}>
                    ${walletSummary.availableBalance.toFixed(2)}
                  </div>
                  <div style={{ fontSize: 11, color: '#64748b', marginTop: 4 }}>
                    Total Delivered Payout - Total Withdrawn
                  </div>
                </Card>
              </Col>

              <Col xs={24} sm={12} xl={6}>
                <Card bodyStyle={{ padding: 16 }} style={{ borderRadius: 8, height: '100%', borderLeft: '4px solid #2563eb' }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
                    <span style={{ fontSize: 13, color: '#64748b', fontWeight: 600 }}>Total Earnings (Delivered)</span>
                    <div style={{ ...iconWrapperStyle, background: '#2563eb18' }}>
                      <TrendingUp size={18} color="#2563eb" />
                    </div>
                  </div>
                  <div style={{ fontSize: 24, fontWeight: 700, color: '#2563eb' }}>
                    ${walletSummary.totalDeliveredEarnings.toFixed(2)}
                  </div>
                  <div style={{ fontSize: 11, color: '#64748b', marginTop: 4 }}>
                    From {walletSummary.deliveredOrdersCount} delivered orders credited
                  </div>
                </Card>
              </Col>

              <Col xs={24} sm={12} xl={6}>
                <Card bodyStyle={{ padding: 16 }} style={{ borderRadius: 8, height: '100%', borderLeft: '4px solid #dc2626' }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
                    <span style={{ fontSize: 13, color: '#64748b', fontWeight: 600 }}>Total Withdrawn (Paid)</span>
                    <div style={{ ...iconWrapperStyle, background: '#dc262618' }}>
                      <TrendingDown size={18} color="#dc2626" />
                    </div>
                  </div>
                  <div style={{ fontSize: 24, fontWeight: 700, color: '#dc2626' }}>
                    ${walletSummary.totalCompletedWithdrawals.toFixed(2)}
                  </div>
                  <div style={{ fontSize: 11, color: '#64748b', marginTop: 4 }}>
                    {walletSummary.completedWithdrawalsCount} payout transfers completed
                  </div>
                </Card>
              </Col>

              <Col xs={24} sm={12} xl={6}>
                <Card bodyStyle={{ padding: 16 }} style={{ borderRadius: 8, height: '100%', borderLeft: '4px solid #d97706' }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
                    <span style={{ fontSize: 13, color: '#64748b', fontWeight: 600 }}>Pending Withdrawals</span>
                    <div style={{ ...iconWrapperStyle, background: '#d9770618' }}>
                      <Clock size={18} color="#d97706" />
                    </div>
                  </div>
                  <div style={{ fontSize: 24, fontWeight: 700, color: '#d97706' }}>
                    ${walletSummary.totalPendingWithdrawals.toFixed(2)}
                  </div>
                  <div style={{ fontSize: 11, color: '#64748b', marginTop: 4 }}>
                    {walletSummary.pendingWithdrawalsCount} request(s) awaiting processing
                  </div>
                </Card>
              </Col>
            </Row>

            {/* Filter & Search Bar */}
            <Card bodyStyle={{ padding: 16 }} style={{ borderRadius: 8, marginBottom: 16 }}>
              <Row gutter={[12, 12]} align="middle">
                <Col xs={24} md={10}>
                  <Input
                    placeholder="Search by ID, Txn Ref, bank, notes..."
                    prefix={<SearchOutlined style={{ color: '#94a3b8' }} />}
                    value={walletSearch}
                    onChange={(e) => setWalletSearch(e.target.value)}
                    allowClear
                    style={{ borderRadius: 6 }}
                  />
                </Col>

                <Col xs={12} md={5}>
                  <Select
                    value={walletStatusFilter}
                    onChange={setWalletStatusFilter}
                    style={{ width: '100%' }}
                    options={[
                      { label: 'All Statuses', value: 'all' },
                      { label: 'Completed / Paid', value: 'completed' },
                      { label: 'Pending', value: 'pending' },
                      { label: 'Rejected / Cancelled', value: 'rejected' },
                    ]}
                  />
                </Col>

                <Col xs={24} md={6}>
                  <DatePicker.RangePicker
                    value={walletDateRange}
                    onChange={setWalletDateRange}
                    style={{ width: '100%', borderRadius: 6 }}
                    placeholder={['Start Date', 'End Date']}
                  />
                </Col>

                <Col xs={12} md={3} style={{ textAlign: 'right' }}>
                  <Button
                    onClick={() => {
                      setWalletSearch('');
                      setWalletStatusFilter('all');
                      setWalletDateRange(null);
                    }}
                    style={{ borderRadius: 6, width: '100%' }}
                  >
                    Reset Filters
                  </Button>
                </Col>
              </Row>
              <div style={{ marginTop: 10, fontSize: 12, color: '#64748b', textAlign: 'right' }}>
                Showing <strong>{filteredWalletTransactions.length}</strong> of <strong>{walletSummary.allTransactions.length}</strong> total withdrawal transactions
              </div>
            </Card>

            {/* Transactions Ledger Table (Zero horizontal scroll; click '+' for extra columns) */}
            <Card bodyStyle={{ padding: 0 }} style={{ borderRadius: 8, overflow: 'hidden' }}>
              <Table
                columns={walletTableColumns}
                dataSource={filteredWalletTransactions}
                rowKey="key"
                loading={walletLoading}
                expandable={{
                  expandedRowRender: renderExpandedWalletRow,
                  rowExpandable: () => true,
                  columnWidth: 44,
                  expandIcon: renderPlusExpandIcon,
                }}
                pagination={{
                  pageSize: 15,
                  showSizeChanger: true,
                  pageSizeOptions: ['10', '15', '30', '50'],
                  showTotal: (total, range) => `${range[0]}-${range[1]} of ${total} withdrawals`,
                }}
              />
            </Card>
          </TabPane>

          {/* Bank Details Tab */}
          <TabPane tab={<span><Banknote size={16} /> Bank Details</span>} key="4">
            <Row gutter={[16, 16]}>
              <Col xs={24} lg={12}>
                <Card title="Bank Account Information" className="h-100">
                  <InfoRow
                    icon={<Banknote size={16} />}
                    label="Bank Name"
                    value={riderData?.bank_name || 'Not Provided'}
                  />
                  <InfoRow
                    icon={<User size={16} />}
                    label="Account Holder Name"
                    value={riderData?.account_holder_name || riderName}
                  />
                  <InfoRow
                    icon={<FileText size={16} />}
                    label="Account Number"
                    value={riderData?.account_number || 'Not Provided'}
                  />
                  <InfoRow
                    icon={<FileText size={16} />}
                    label="Transit Number"
                    value={riderData?.transit_number || 'Not Provided'}
                  />
                  <InfoRow
                    icon={<FileText size={16} />}
                    label="Institution Number"
                    value={riderData?.institution_number || 'Not Provided'}
                  />
                </Card>
              </Col>

              <Col xs={24} lg={12}>
                <Card title="Void Cheque Document" className="h-100">
                  {riderData?.void_cheque ? (
                    <div style={{ textAlign: 'center', padding: '16px' }}>
                      <Image
                        src={riderData.void_cheque}
                        alt="Void Cheque"
                        style={{ maxWidth: '100%', maxHeight: 220, borderRadius: 8, border: '1px solid #e2e8f0' }}
                        preview={{ zIndex: 3000 }}
                      />
                      <div style={{ marginTop: 8, fontSize: 12, color: '#64748b' }}>Click image to preview full resolution void cheque</div>
                    </div>
                  ) : (
                    <div style={{ textAlign: 'center', padding: '40px 0', color: '#94a3b8' }}>
                      <FileText size={36} />
                      <div style={{ marginTop: 8 }}>No Void Cheque Document Uploaded</div>
                    </div>
                  )}
                </Card>
              </Col>
            </Row>
          </TabPane>
        </Tabs>
      </div>

      {/* Itemized Order View Modal for Rider */}
      <Modal
        title={
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <span style={{ fontWeight: 700, fontSize: 16 }}>
              Order #{selectedRiderOrder?.order_uid || selectedRiderOrder?.id}
            </span>
            {selectedRiderOrder && (
              <Tag color={getRiderOrderStatus(selectedRiderOrder.order_status).color} style={{ borderRadius: 12, fontWeight: 600 }}>
                {getRiderOrderStatus(selectedRiderOrder.order_status).text}
              </Tag>
            )}
          </div>
        }
        open={!!selectedRiderOrder}
        onCancel={() => setSelectedRiderOrder(null)}
        footer={null}
        width={750}
        style={{ top: 40 }}
      >
        {selectedRiderOrder && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16, paddingTop: 8 }}>
            {/* Customer & Address Details */}
            <Card size="small" title="Customer Details" style={{ borderRadius: 8, background: '#f8fafc' }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: 13 }}>
                <div><strong>Order Date & Time:</strong> {selectedRiderOrder.order_date || selectedRiderOrder.created_at ? dayjs(selectedRiderOrder.order_date || selectedRiderOrder.created_at).format('DD MMM YYYY, hh:mm A') : '-'}</div>
                <div><strong>Customer Name:</strong> {[selectedRiderOrder.customer?.firstname, selectedRiderOrder.customer?.lastname].filter(Boolean).join(' ') || selectedRiderOrder.firstname || '-'}</div>
                <div><strong>Email:</strong> {selectedRiderOrder.customer?.email || selectedRiderOrder.email || '-'}</div>
                <div><strong>Phone:</strong> {[selectedRiderOrder.customer?.prefix || selectedRiderOrder.prefix, selectedRiderOrder.customer?.phonenumber || selectedRiderOrder.phonenumber].filter(Boolean).join(' ') || '-'}</div>
                <div><strong>Delivery Address:</strong> {typeof selectedRiderOrder.customer?.address === 'string' ? selectedRiderOrder.customer.address : (typeof selectedRiderOrder.address === 'string' ? selectedRiderOrder.address : selectedRiderOrder.address?.address || '-')}</div>
              </div>
            </Card>

            {/* Product Table */}
            <Card size="small" title="Order Items" style={{ borderRadius: 8 }}>
              <Table
                dataSource={selectedRiderOrder.products || []}
                rowKey={(p, idx) => idx}
                pagination={false}
                size="small"
                columns={[
                  {
                    title: 'Item',
                    dataIndex: 'product_name',
                    render: (text, record) => (
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        {record.product_image && (
                          <img src={record.product_image} alt="Product" style={{ width: 36, height: 36, borderRadius: 6, objectFit: 'cover' }} />
                        )}
                        <span style={{ fontWeight: 600 }}>{text}</span>
                      </div>
                    ),
                  },
                  {
                    title: 'Qty',
                    dataIndex: 'product_quantity',
                    align: 'center',
                    render: (q) => <Tag color="blue">{q}</Tag>,
                  },
                  {
                    title: 'Unit Price',
                    dataIndex: 'single_item_price',
                    align: 'right',
                    render: (p) => `$${Number(p || 0).toFixed(2)}`,
                  },
                  {
                    title: 'Total',
                    dataIndex: 'total_item_price',
                    align: 'right',
                    render: (p) => <strong style={{ color: '#088b46' }}>${Number(p || 0).toFixed(2)}</strong>,
                  },
                ]}
              />
            </Card>

            {/* Rider Payout Breakdown */}
            {(() => {
              const { itemsPrice, delCharge, fastDelCharge, tipAmt, tipPct, overallAmt, vendorShare, totalRiderShare } = computeOrderFinancials(selectedRiderOrder);
              return (
                <Card size="small" title="Financial & Earnings Breakdown" style={{ borderRadius: 8, background: '#f0fdf4' }}>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: 13 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <span>Items Subtotal:</span>
                      <strong>${itemsPrice.toFixed(2)}</strong>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', color: '#0284c7' }}>
                      <span>🛵 Rider Delivery Charge (rider_deliveryCharge):</span>
                      <strong>${delCharge.toFixed(2)}</strong>
                    </div>
                    {fastDelCharge > 0 && (
                      <div style={{ display: 'flex', justifyContent: 'space-between', color: '#0284c7' }}>
                        <span>⚡ Express Fast Delivery Charge:</span>
                        <strong>+${fastDelCharge.toFixed(2)}</strong>
                      </div>
                    )}
                    {tipAmt > 0 && (
                      <div style={{ display: 'flex', justifyContent: 'space-between', color: '#088b46' }}>
                        <span>🎁 Customer Tip {tipPct > 0 ? `(${tipPct}%)` : ''}:</span>
                        <strong>+${tipAmt.toFixed(2)}</strong>
                      </div>
                    )}
                    <div style={{ display: 'flex', justifyContent: 'space-between', color: '#334155', fontWeight: 600 }}>
                      <span>Overall Total Amount:</span>
                      <strong>${overallAmt.toFixed(2)}</strong>
                    </div>
                    <Divider style={{ margin: '6px 0' }} />
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 17, fontWeight: 700, color: '#088b46' }}>
                      <span>Net Rider Share (Earnings):</span>
                      <span>
                        ${totalRiderShare.toFixed(2)}
                      </span>
                    </div>
                  </div>
                </Card>
              );
            })()}
          </div>
        )}
      </Modal>

      {/* Update Rider Withdrawal Status Modal (matching rider-withdrawals page) */}
      <Modal
        title={`Update Rider Withdrawal Status - Request #${selectedWithdrawalRecord?.id || ''} (${selectedWithdrawalRecord?.payout_id || selectedWithdrawalRecord?.withdrawal_uid || ''})`}
        open={withdrawalUpdateModalOpen}
        onCancel={() => setWithdrawalUpdateModalOpen(false)}
        footer={null}
        destroyOnClose
        width={620}
      >
        {selectedWithdrawalRecord && (
          <div>
            {/* Rider & Account Summary Card */}
            <div style={{
              background: '#f8fafc',
              border: '1px solid #e2e8f0',
              borderRadius: 8,
              padding: '14px 16px',
              marginBottom: 16
            }}>
              <div style={{
                display: 'flex',
                alignItems: 'center',
                gap: 8,
                fontWeight: 600,
                color: '#0f172a',
                fontSize: 14,
                marginBottom: 10,
                paddingBottom: 8,
                borderBottom: '1px solid #e2e8f0'
              }}>
                <UserOutlined style={{ color: '#088b46' }} />
                <span>Rider & Account Details</span>
              </div>
              <Row gutter={[12, 10]}>
                <Col span={12}>
                  <div style={{ fontSize: 11, color: '#64748b' }}>Rider Name</div>
                  <div style={{ fontWeight: 600, color: '#1e293b' }}>
                    {selectedWithdrawalRecord?.rider_name || riderName || 'Rider'}
                  </div>
                </Col>
                <Col span={12}>
                  <div style={{ fontSize: 11, color: '#64748b' }}>Custom ID / Phone</div>
                  <div style={{ fontWeight: 600, color: '#1e293b' }}>
                    {riderData?.custom_id || `RID#${riderIdNumber}`} {riderData?.phonenumber ? `• ${formatPhone(riderData.phonenumber, riderData.prefix)}` : ''}
                  </div>
                </Col>
                <Col span={12}>
                  <div style={{ fontSize: 11, color: '#64748b' }}>Requested Amount</div>
                  <div style={{ fontWeight: 700, color: '#059669', fontSize: 15 }}>
                    ${Number(selectedWithdrawalRecord?.amount || selectedWithdrawalRecord?.requested_amount || 0).toFixed(2)}
                  </div>
                </Col>
                <Col span={12}>
                  <div style={{ fontSize: 11, color: '#64748b' }}>Current Status</div>
                  <div>
                    {(() => {
                      const sVal = selectedWithdrawalRecord?.status || selectedWithdrawalRecord?.withdrawal_status;
                      const info = getWithdrawalStatusInfo(sVal);
                      return <Tag color={info.color} icon={info.icon} style={{ borderRadius: 10, fontWeight: 600 }}>{info.label}</Tag>;
                    })()}
                  </div>
                </Col>
                <Col span={12}>
                  <div style={{ fontSize: 11, color: '#64748b' }}>Bank & Account</div>
                  <div style={{ fontWeight: 600, color: '#1e293b', fontSize: 12 }}>
                    {selectedWithdrawalRecord?.bank_name || riderData?.bank_name || 'Bank'} (A/C: {selectedWithdrawalRecord?.account_number || riderData?.account_number || 'N/A'})
                  </div>
                </Col>
                <Col span={12}>
                  <div style={{ fontSize: 11, color: '#64748b' }}>Transit & Inst. No</div>
                  <div style={{ fontWeight: 600, color: '#1e293b', fontSize: 12 }}>
                    Transit: {selectedWithdrawalRecord?.transit_number || riderData?.transit_number || 'N/A'} | Inst: {selectedWithdrawalRecord?.institution_number || riderData?.institution_number || 'N/A'}
                  </div>
                </Col>
                {selectedWithdrawalRecord?.notes && (
                  <Col span={24}>
                    <div style={{ fontSize: 11, color: '#64748b' }}>Rider Note</div>
                    <div style={{ fontStyle: 'italic', color: '#475569', fontSize: 12, background: '#f1f5f9', padding: '6px 10px', borderRadius: 6, marginTop: 2 }}>
                      "{selectedWithdrawalRecord.notes}"
                    </div>
                  </Col>
                )}
              </Row>
            </div>

            {/* Status Update Form */}
            <Form form={withdrawalUpdateForm} layout="vertical" onFinish={handleWithdrawalUpdateSubmit}>
              <Form.Item
                name="status"
                label={<span style={{ fontWeight: 600 }}>Withdrawal Status</span>}
                rules={[{ required: true, message: 'Please select a status' }]}
              >
                <Select
                  options={[
                    {
                      value: 'Approved',
                      label: (
                        <div style={{ padding: '2px 0' }}>
                          <span style={{ fontWeight: 600, color: '#0284c7' }}>Approved (In Progress)</span>
                          <span style={{ fontSize: 11, color: '#64748b', display: 'block' }}>
                            Authorized & queued for bank transfer
                          </span>
                        </div>
                      ),
                    },
                    {
                      value: 'Completed',
                      label: (
                        <div style={{ padding: '2px 0' }}>
                          <span style={{ fontWeight: 600, color: '#16a34a' }}>Completed (Paid)</span>
                          <span style={{ fontSize: 11, color: '#64748b', display: 'block' }}>
                            Funds sent to bank account (enter UTR/Ref below)
                          </span>
                        </div>
                      ),
                    },
                    {
                      value: 'Pending',
                      label: (
                        <div style={{ padding: '2px 0' }}>
                          <span style={{ fontWeight: 600, color: '#d97706' }}>Pending</span>
                          <span style={{ fontSize: 11, color: '#64748b', display: 'block' }}>
                            Awaiting admin review & verification
                          </span>
                        </div>
                      ),
                    },
                    {
                      value: 'Failed',
                      label: (
                        <div style={{ padding: '2px 0' }}>
                          <span style={{ fontWeight: 600, color: '#dc2626' }}>Failed</span>
                          <span style={{ fontSize: 11, color: '#64748b', display: 'block' }}>
                            Bank transfer or gateway failed
                          </span>
                        </div>
                      ),
                    },
                    {
                      value: 'Rejected',
                      label: (
                        <div style={{ padding: '2px 0' }}>
                          <span style={{ fontWeight: 600, color: '#dc2626' }}>Rejected</span>
                          <span style={{ fontSize: 11, color: '#64748b', display: 'block' }}>
                            Request declined by admin (funds stay in wallet)
                          </span>
                        </div>
                      ),
                    },
                  ]}
                />
              </Form.Item>

              {/* Status Explanation Callout */}
              <div
                style={{
                  background: '#f8fafc',
                  border: '1px solid #e2e8f0',
                  borderRadius: 8,
                  padding: '10px 14px',
                  marginBottom: 16,
                  fontSize: 12,
                }}
              >
                <div style={{ fontWeight: 600, color: '#1e293b', marginBottom: 4, display: 'flex', alignItems: 'center', gap: 6 }}>
                  <InfoCircleOutlined style={{ color: '#2563eb' }} />
                  What each status means:
                </div>
                <div style={{ color: '#475569', lineHeight: 1.5 }}>
                  <div><strong style={{ color: '#0284c7' }}>Approved:</strong> Admin verified the request. Payout is in transit / scheduled for bank transfer.</div>
                  <div><strong style={{ color: '#16a34a' }}>Completed:</strong> Money has been paid to the rider bank account. Transaction UTR / Ref is required.</div>
                  <div><strong style={{ color: '#d97706' }}>Pending:</strong> Initial state awaiting admin verification.</div>
                  <div><strong style={{ color: '#dc2626' }}>Failed:</strong> Bank transfer failed (invalid account, IFSC, transit no, or server error).</div>
                  <div><strong style={{ color: '#dc2626' }}>Rejected:</strong> Request declined by admin. Funds remain in rider's wallet.</div>
                </div>
              </div>

              <Form.Item
                name="transaction_ref"
                label={<span style={{ fontWeight: 600 }}>Transaction Reference / UTR Number</span>}
                extra="Enter UPI / Bank Reference / UTR Number for payout tracking"
              >
                <Input placeholder="e.g. TXN99887766 or UTR12345678" />
              </Form.Item>

              <Form.Item
                name="admin_remarks"
                label={<span style={{ fontWeight: 600 }}>Admin Remarks / Notes</span>}
              >
                <Input.TextArea
                  rows={3}
                  placeholder="e.g. Withdrawal processed successfully to rider bank account via IMPS"
                />
              </Form.Item>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 20 }}>
                <Button onClick={() => setWithdrawalUpdateModalOpen(false)}>Cancel</Button>
                <Button type="primary" htmlType="submit" loading={withdrawalUpdating} style={{ fontWeight: 600 }}>
                  Update Status
                </Button>
              </div>
            </Form>
          </div>
        )}
      </Modal>

      {/* Withdrawal Details Modal */}
      <Modal
        title={
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <Wallet size={18} color="#088b46" />
            <span style={{ fontWeight: 700 }}>
              Withdrawal Details #{selectedWithdrawalDetail?.payout_id || selectedWithdrawalDetail?.withdrawal_uid || selectedWithdrawalDetail?.id}
            </span>
            {selectedWithdrawalDetail && (
              <Tag
                color={
                  ['completed', 'approved', 'success', 'paid'].includes(String(selectedWithdrawalDetail.status || selectedWithdrawalDetail.withdrawal_status || '').toLowerCase())
                    ? 'green'
                    : String(selectedWithdrawalDetail.status || selectedWithdrawalDetail.withdrawal_status || '').toLowerCase() === 'pending'
                    ? 'orange'
                    : 'red'
                }
                style={{ borderRadius: 12, fontWeight: 600, marginLeft: 8 }}
              >
                {String(selectedWithdrawalDetail.status || selectedWithdrawalDetail.withdrawal_status || 'Pending').toUpperCase()}
              </Tag>
            )}
          </div>
        }
        open={!!selectedWithdrawalDetail}
        onCancel={() => setSelectedWithdrawalDetail(null)}
        footer={[
          <Button
            key="update"
            type="primary"
            icon={<EditOutlined />}
            onClick={() => {
              const rec = selectedWithdrawalDetail;
              setSelectedWithdrawalDetail(null);
              handleOpenWithdrawalUpdateModal(rec);
            }}
            style={{ fontWeight: 600 }}
          >
            Update Status
          </Button>,
          <Button key="close" onClick={() => setSelectedWithdrawalDetail(null)}>
            Close
          </Button>,
        ]}
        width={620}
      >
        {selectedWithdrawalDetail && (
          <div>
            <div style={{ background: '#f8fafc', padding: '16px 20px', borderRadius: 8, marginBottom: 16, border: '1px solid #e2e8f0' }}>
              <div style={{ fontSize: 13, color: '#64748b' }}>Requested Amount</div>
              <div style={{ fontSize: 26, fontWeight: 700, color: '#059669', marginTop: 2 }}>
                ${Number(selectedWithdrawalDetail.amount || selectedWithdrawalDetail.requested_amount || 0).toFixed(2)}
              </div>
              <div style={{ fontSize: 12, color: '#94a3b8', marginTop: 4 }}>
                Requested on:{' '}
                {selectedWithdrawalDetail.created_at || selectedWithdrawalDetail.date
                  ? dayjs(selectedWithdrawalDetail.created_at || selectedWithdrawalDetail.date).format('DD MMMM YYYY, hh:mm A')
                  : 'N/A'}
              </div>
            </div>

            <Card size="small" title="Rider Bank Account Details" style={{ marginBottom: 16, borderRadius: 8 }}>
              <Row gutter={[12, 12]}>
                <Col span={12}>
                  <div style={{ fontSize: 11, color: '#64748b' }}>Bank Name</div>
                  <div style={{ fontWeight: 600, color: '#1e293b' }}>
                    {selectedWithdrawalDetail.bank_name || selectedWithdrawalDetail.bank_details?.bank_name || riderData?.bank_name || 'Not Provided'}
                  </div>
                </Col>
                <Col span={12}>
                  <div style={{ fontSize: 11, color: '#64748b' }}>Account Holder</div>
                  <div style={{ fontWeight: 600, color: '#1e293b' }}>
                    {selectedWithdrawalDetail.account_holder_name || selectedWithdrawalDetail.bank_details?.account_holder_name || riderData?.account_holder_name || riderName || 'Not Provided'}
                  </div>
                </Col>
                <Col span={12}>
                  <div style={{ fontSize: 11, color: '#64748b' }}>Account Number</div>
                  <div style={{ fontWeight: 600, color: '#1e293b' }}>
                    {selectedWithdrawalDetail.account_number || selectedWithdrawalDetail.bank_details?.account_number || riderData?.account_number || 'Not Provided'}
                  </div>
                </Col>
                <Col span={12}>
                  <div style={{ fontSize: 11, color: '#64748b' }}>Transit / Branch No</div>
                  <div style={{ fontWeight: 600, color: '#1e293b' }}>
                    {selectedWithdrawalDetail.transit_number || riderData?.transit_number || 'Not Provided'}
                  </div>
                </Col>
                <Col span={12}>
                  <div style={{ fontSize: 11, color: '#64748b' }}>Institution Number</div>
                  <div style={{ fontWeight: 600, color: '#1e293b' }}>
                    {selectedWithdrawalDetail.institution_number || riderData?.institution_number || 'Not Provided'}
                  </div>
                </Col>
                <Col span={12}>
                  <div style={{ fontSize: 11, color: '#64748b' }}>Transaction Ref</div>
                  <div style={{ fontWeight: 600, color: '#1e293b' }}>
                    {selectedWithdrawalDetail.transaction_ref || selectedWithdrawalDetail.transaction_reference || 'N/A'}
                  </div>
                </Col>
              </Row>
            </Card>

            {(selectedWithdrawalDetail.notes || selectedWithdrawalDetail.admin_remarks) && (
              <Card size="small" title="Notes & Remarks" style={{ borderRadius: 8 }}>
                {selectedWithdrawalDetail.notes && (
                  <div style={{ marginBottom: 6 }}>
                    <div style={{ fontSize: 11, color: '#64748b' }}>Rider Notes:</div>
                    <div style={{ fontSize: 13, color: '#1e293b' }}>{selectedWithdrawalDetail.notes}</div>
                  </div>
                )}
                {selectedWithdrawalDetail.admin_remarks && (
                  <div>
                    <div style={{ fontSize: 11, color: '#64748b' }}>Admin Remarks:</div>
                    <div style={{ fontSize: 13, color: '#1e293b', fontWeight: 500 }}>{selectedWithdrawalDetail.admin_remarks}</div>
                  </div>
                )}
              </Card>
            )}
          </div>
        )}
      </Modal>
      {/* Block Rider Payment & Bank Transactions Modal */}
      <Modal
        title={
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: '#dc2626' }}>
            <StopOutlined style={{ fontSize: 18 }} />
            <span>Block Rider Payment & Bank Transactions</span>
          </div>
        }
        open={txBlockModalVisible}
        onCancel={() => {
          if (!txBlockLoading) {
            setTxBlockModalVisible(false);
          }
        }}
        footer={[
          <Button key="cancel" onClick={() => setTxBlockModalVisible(false)} disabled={txBlockLoading}>
            Cancel
          </Button>,
          <Button
            key="submit"
            type="primary"
            danger
            loading={txBlockLoading}
            onClick={handleConfirmTxBlock}
            icon={<StopOutlined />}
            style={{ fontWeight: 600 }}
          >
            Confirm & Block Transactions
          </Button>,
        ]}
        destroyOnClose
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div style={{ padding: '10px 14px', background: '#f8fafc', borderRadius: 8, border: '1px solid #e2e8f0' }}>
            <div style={{ fontWeight: 600, color: '#0f172a', fontSize: 14 }}>
              {riderName}
            </div>
            <div style={{ fontSize: 12, color: '#64748b', marginTop: 2 }}>
              ID: <strong>{riderData?.custom_id || riderData?.rider_id || `RID#${riderIdNumber}`}</strong>
              {riderData?.phonenumber && ` • 📞 ${riderData.phonenumber}`}
            </div>
          </div>

          <Alert
            type="error"
            showIcon
            message="Bank Withdrawals & Payout Requests Will Be Stopped"
            description="Setting payment_transaction_status to 1 prevents this rider from submitting withdrawal requests and stops all payouts into their bank account."
            style={{ fontSize: 12.5 }}
          />

          <div>
            <label style={{ display: 'block', fontWeight: 600, fontSize: 13, marginBottom: 6 }}>
              Reason for Transaction Block: <span style={{ color: '#dc2626' }}>*</span>
            </label>
            <Select
              value={txBlockReason}
              onChange={setTxBlockReason}
              style={{ width: '100%' }}
              options={[
                { label: 'Suspicious Financial Activity / Fraud Risk', value: 'Suspicious Financial Activity' },
                { label: 'Bank Account Details Under Review / Invalid Bank Info', value: 'Bank Details Review' },
                { label: 'Disputed Order Deliveries / High Cancellation Rate', value: 'Disputed Deliveries' },
                { label: 'Pending Documentation / Verification Hold', value: 'Verification Hold' },
                { label: 'Rider Requested Financial Pause', value: 'Rider Requested Pause' },
                { label: 'Other', value: 'Other' },
              ]}
            />
          </div>

          <div>
            <label style={{ display: 'block', fontWeight: 600, fontSize: 13, marginBottom: 6 }}>
              Additional Remarks / Notes:
            </label>
            <Input.TextArea
              rows={3}
              placeholder="Enter internal notes or reason for stopping bank transactions..."
              value={txBlockRemarks}
              onChange={(e) => setTxBlockRemarks(e.target.value)}
            />
          </div>
        </div>
      </Modal>

      {/* Unblock Rider Bank Transactions Modal */}
      <Modal
        title={
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: '#16a34a' }}>
            <CheckCircleOutlined style={{ fontSize: 18 }} />
            <span>Unblock Rider Bank Transactions</span>
          </div>
        }
        open={txUnblockModalVisible}
        onCancel={() => {
          if (!txUnblockLoading) {
            setTxUnblockModalVisible(false);
          }
        }}
        footer={[
          <Button key="cancel" onClick={() => setTxUnblockModalVisible(false)} disabled={txUnblockLoading}>
            Cancel
          </Button>,
          <Button
            key="submit"
            type="primary"
            loading={txUnblockLoading}
            onClick={handleConfirmTxUnblock}
            icon={<CheckCircleOutlined />}
            style={{ backgroundColor: '#16a34a', borderColor: '#16a34a', fontWeight: 600 }}
          >
            Allow & Restore Transactions
          </Button>,
        ]}
      >
        <p style={{ margin: 0, fontSize: 13.5 }}>
          Are you sure you want to unblock bank transactions for rider <strong>{riderName}</strong>?
          This will set <code>payment_transaction_status</code> back to <strong>0 (Working)</strong> and allow the rider to request bank withdrawals again.
        </p>
      </Modal>
    </div>
  );
};

export default RiderDashboard;