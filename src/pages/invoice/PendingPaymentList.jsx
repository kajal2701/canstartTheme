import { useState, useMemo, useEffect, useCallback } from "react";
import { useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import { toast } from "react-toastify";

import Icon from "@/components/ui/Icon";
import DataTable from "@/components/ui/DataTable";
import Modal from "@/components/ui/Modal";
import { getPendingPayments } from "@/services/paymentService";
import { resendFinalQuote } from "@/services/quoteService";
import { formatDate } from "@/utils/formatters";
import { encodeId } from "@/utils/mappers";
import { getSalesmanRowClassName } from "@/utils/helperFunctions";
import confirmAction from "@/utils/confirmAction";

const CLOSED_NOTE_MODAL = { open: false, quoteNo: "", note: "" };

const formatMoney = (value) => `$${(parseFloat(value) || 0).toFixed(2)}`;

const mapPayment = (item) => ({
  quoteId: item.quote_id,
  quoteNo: item.quote_no,
  customerName: item.customer_name || "-",
  salesman: item.salesman || "-",
  lastPaymentDate: item.last_payment_date,
  mainTotal: item.main_total || "0",
  totalPaid: item.total_paid || "0",
  pendingAmount: item.pending_payment_amount || "0",
  paymentNotes: item.payment_notes || "",
});

const Placeholder = () => (
  <span className="text-sm text-gray-400 dark:text-gray-500 font-medium">-</span>
);

const TextCell = ({ value, className = "text-gray-700 dark:text-gray-300" }) => (
  <span className={`text-sm ${className}`}>{value}</span>
);

const MoneyCell = ({ value, className }) => (
  <span className={`text-sm font-semibold ${className}`}>{formatMoney(value)}</span>
);

/* ------------------------------------------------------------------ */
/* Component                                                           */
/* ------------------------------------------------------------------ */

const PendingPaymentList = () => {
  const navigate = useNavigate();
  const userId = useSelector((state) => state.auth.user?.user_id ?? "");
  const role = useSelector((state) => state.auth.user?.role ?? "");
  const [rows, setRows] = useState([]);
  const [salesmanFilter, setSalesmanFilter] = useState("all");
  const [loading, setLoading] = useState(false);
  const [sendingId, setSendingId] = useState(null);
  const [noteModal, setNoteModal] = useState(CLOSED_NOTE_MODAL);

  const closeNoteModal = useCallback(() => setNoteModal(CLOSED_NOTE_MODAL), []);
  const goToQuote = useCallback(
    (quoteId) => navigate(`/quote/view_quote_admin/${quoteId}`),
    [navigate]
  );

  const handleSendReminder = useCallback(
    async ({ quoteId }) => {
      if (sendingId) return; // prevent double-sends while one is in flight

      const result = await confirmAction({
        title: "Are you sure?",
        text: "Do you want to send the invoice?",
        confirmButtonText: "Yes",
      });
      const confirmed = result === true || result?.isConfirmed === true;
      if (!confirmed) return;

      try {
        setSendingId(quoteId);
        const res = await resendFinalQuote({ quote_id: quoteId, send_email: true });
        if (res.success) {
          toast.success(res.message || "Pending payment reminder invoice sent successfully!");
        } else {
          toast.error(res.message || "Failed to send invoice reminder.");
        }
      } catch (err) {
        toast.error(err.message || "Error sending invoice reminder.");
      } finally {
        setSendingId(null);
      }
    },
    [sendingId]
  );

  const columns = useMemo(
    () => [
      {
        Header: "Quote No.",
        accessor: "quoteNo",
        Cell: ({ row, cell: { value } }) => (
          <button
            type="button"
            className="font-semibold text-blue-600 dark:text-blue-400 hover:text-blue-800 dark:hover:text-blue-300 hover:underline transition-colors"
            title="View Quote Details"
            onClick={() => goToQuote(row.original.quoteId)}
          >
            {value}
          </button>
        ),
      },
      {
        Header: "Customer Name",
        accessor: "customerName",
        Cell: ({ cell: { value } }) => (
          <TextCell value={value} className="font-medium text-gray-800 dark:text-gray-200 block" />
        ),
      },
      {
        Header: "Salesman",
        accessor: "salesman",
        Cell: ({ cell: { value } }) => <TextCell value={value} />,
      },
      {
        Header: "Date Of Last Payment",
        accessor: "lastPaymentDate",
        Cell: ({ cell: { value } }) =>
          value ? <TextCell value={formatDate(value)} /> : <Placeholder />,
      },
      {
        Header: "Main Total",
        accessor: "mainTotal",
        Cell: ({ cell: { value } }) => (
          <MoneyCell value={value} className="text-gray-900 dark:text-gray-100" />
        ),
      },
      {
        Header: "Deposit Paid",
        accessor: "totalPaid",
        Cell: ({ cell: { value } }) => (
          <MoneyCell value={value} className="text-emerald-600 dark:text-emerald-400" />
        ),
      },
      {
        Header: "Pending Payment",
        accessor: "pendingAmount",
        Cell: ({ cell: { value } }) => (
          <MoneyCell value={value} className="text-red-600 dark:text-red-400" />
        ),
      },
      {
        Header: "Payment Notes",
        accessor: "paymentNotes",
        Cell: ({ row, cell: { value } }) =>
          value?.trim() ? (
            <div className="flex justify-start items-center">
              <button
                type="button"
                className="icon-btn hover:bg-blue-50 dark:hover:bg-blue-900/40 text-blue-600 dark:text-blue-400"
                title="View Payment Note"
                onClick={() =>
                  setNoteModal({ open: true, quoteNo: row.original.quoteNo, note: value })
                }
              >
                <Icon icon="ph:note-pencil" className="text-lg" />
              </button>
            </div>
          ) : (
            <Placeholder />
          ),
      },
      {
        Header: "Actions",
        accessor: "actions",
        Cell: ({ row }) => {
          const isSending = sendingId === row.original.quoteId;
          return (
            <div className="flex items-center justify-center space-x-2 rtl:space-x-reverse">
              <button
                type="button"
                className="icon-btn hover:bg-blue-50 dark:hover:bg-blue-900/40 text-blue-600 dark:text-blue-400"
                disabled={Boolean(sendingId)}
                title="Send Invoice"
                onClick={() => handleSendReminder(row.original)}
              >
                <Icon
                  icon={isSending ? "ph:spinner-gap" : "ph:paper-plane-tilt"}
                  className={`text-base ${isSending ? "animate-spin" : ""}`}
                />
              </button>

              <button
                type="button"
                className="icon-btn hover:bg-blue-50 dark:hover:bg-blue-900/40"
                title="View Quote"
                onClick={() => goToQuote(row.original.quoteId)}
              >
                <Icon icon="ph:eye" />
              </button>

              <button
                type="button"
                className="icon-btn hover:bg-green-50 dark:hover:bg-green-900/40"
                title="Print / View Invoice"
                onClick={() =>
                  navigate(`/users/quote_final_invoice/${encodeId(row.original.quoteId)}`)
                }
              >
                <Icon icon="ph:printer" />
              </button>
            </div>
          );
        },
      },
    ],
    [navigate, goToQuote, handleSendReminder, sendingId]
  );

  useEffect(() => {
    let cancelled = false;

    (async () => {
      try {
        setLoading(true);
        const list = await getPendingPayments(userId, role);
        if (!cancelled) setRows(Array.isArray(list) ? list.map(mapPayment) : []);
      } catch (err) {
        console.error("Failed to load pending payments:", err);
        if (!cancelled) setRows([]);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [userId, role]);

  const uniqueSalesmen = useMemo(
    () => [...new Set(rows.map((r) => r.salesman).filter((s) => s && s !== "-"))].sort(),
    [rows]
  );

  const filteredRows = useMemo(() => {
    if (salesmanFilter === "all") return rows;
    return rows.filter((r) => r.salesman === salesmanFilter);
  }, [rows, salesmanFilter]);

  const salesmanFilterDropdown = (
    <select
      className="text-sm border border-gray-200 dark:border-gray-600 rounded-lg px-3 py-2 bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300 outline-none"
      value={salesmanFilter}
      onChange={(e) => setSalesmanFilter(e.target.value)}
    >
      <option value="all">All Salesmen</option>
      {uniqueSalesmen.map((s) => (
        <option key={s} value={s}>
          {s}
        </option>
      ))}
    </select>
  );

  return (
    <>
      <DataTable
        title="Pending Payment List"
        columns={columns}
        data={filteredRows}
        loading={loading}
        initialPageSize={10}
        rightHeaderContent={salesmanFilterDropdown}
        getRowClassName={getSalesmanRowClassName}
      />

      <Modal
        title={`Payment Notes - Quote #${noteModal.quoteNo}`}
        activeModal={noteModal.open}
        onClose={closeNoteModal}
      >
        <div>
          <p className="text-sm text-gray-700 dark:text-gray-300 whitespace-pre-wrap leading-relaxed">
            {noteModal.note}
          </p>
          <div className="mt-5 flex justify-end">
            <button type="button" className="btn btn-sm btn-outline-dark" onClick={closeNoteModal}>
              Close
            </button>
          </div>
        </div>
      </Modal>
    </>
  );
};

export default PendingPaymentList;