import { db } from "../config/firebase";
import {
  collection,
  doc,
  getDoc,
  orderBy,
  query,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  getDocs,
} from "firebase/firestore";
import { getLast12Month, getLast7Days, getYearsRange } from "../utils/common";
import { colors } from "../constants/theme";
import { scale } from "../utils/styling";

export const createOrUpdateTransaction = async (transactionData) => {
  try {
    const { id, type, walletId, amount, image } = transactionData;
    if (!amount || amount <= 0 || !walletId || !type) {
      return { success: false, msg: "Invalid transaction data!" };
    }

    if (!id) {
      let res = await updateWalletForNewTransaction(
        walletId,
        Number(amount),
        type
      );
      if (!res.success) return res;
    }

    const transactionRef = id
      ? doc(db, "transactions", id)
      : doc(collection(db, "transactions"));

    await setDoc(transactionRef, transactionData, { merge: true });

    return {
      success: true,
      data: { ...transactionData, id: transactionRef.id },
    };
  } catch (error) {
    console.log("error creating or updating transaction: ", error);
    return { success: false, msg: error?.message };
  }
};

const updateWalletForNewTransaction = async (walletId, amount, type) => {
  try {
    const walletRef = doc(db, "wallets", walletId);
    const walletSnapshot = await getDoc(walletRef);
    if (!walletSnapshot.exists()) {
      return { success: false, msg: "Wallet not found" };
    }

    const walletData = walletSnapshot.data();

    if (type === "expense" && walletData.amount - amount < 0) {
      return {
        success: false,
        msg: "Selected wallet doesn't have enough balance",
      };
    }

    const updatedWallet = type === "income" ? "totalIncome" : "totalExpense";
    const updatedWalletAmount =
      type === "income"
        ? Number(walletData.amount) + amount
        : Number(walletData.amount) - amount;

    const updatedTotals =
      type === "income"
        ? Number(walletData.totalIncome) + amount
        : Number(walletData.totalExpense) + amount;

    await updateDoc(walletRef, {
      amount: updatedWalletAmount,
      [updatedWallet]: updatedTotals,
    });

    return { success: true };
  } catch (error) {
    console.log("error updating wallet for new transaction", error);
    return { success: false, msg: error.message };
  }
};

export const fetchWeeklyStats = async (uid) => {
  try {
    const today = new Date();
    const sevenDaysAgo = new Date(today);
    sevenDaysAgo.setDate(today.getDate() - 7);
    console.log(sevenDaysAgo);
    

    // будуємо запит
    const transactionQuery = query(
      collection(db, "transactions"),
      where("uid", "==", uid),
      where("date", ">=", Timestamp.fromDate(sevenDaysAgo)),
      where("date", "<=", Timestamp.fromDate(today)),
      orderBy("date", "desc")
    );

    const querySnapshot = await getDocs(transactionQuery);

    const weeklyData = getLast7Days();

    const transactions = [];

    querySnapshot.forEach((doc) => {
      const transaction = doc.data();
      transaction.id = doc.id;
      transactions.push(transaction);

      const transactionDate = transaction.date
        .toDate()
        .toISOString()
        .split("T")[0];

      const dayData = weeklyData.find((day) => day.date === transactionDate);

      if (dayData) {
        if (transaction.type === "income") {
          dayData.income += transaction.amount;
        } else if (transaction.type === "expense") {
          dayData.expense += transaction.amount;
        }
      }
    });

    const stats = weeklyData.flatMap((day) => [
      {
        value: day.income,
        label: day.day,
        spacing: scale(4),
        labelWidth: scale(30),
        frontColor: colors.primary,
      },
      { value: day.expense, frontColor: colors.rose },
    ]);

    return {
      success: true,
      data: {
        stats,
        transactions,
      },
    };
  } catch (error) {
    console.log("error fetching weekly stats", error);
    return { success: false, msg: error.message };
  }
};

export const fetchMontlyStats = async (uid) => {
  try {
    const today = new Date();
    const twelveMonthAgo = new Date(today);
    twelveMonthAgo.setMonth(today.getMonth() - 12);

    // будуємо запит
    const transactionQuery = query(
      collection(db, "transactions"),
      where("date", ">=", Timestamp.fromDate(twelveMonthAgo)),
      where("date", "<=", Timestamp.fromDate(today)),
      orderBy("date", "desc"),
      where("uid", "==", uid)
    );

    const querySnapshot = await getDocs(transactionQuery);

    const monthlyData = getLast12Month();

    const transactions = [];

    querySnapshot.forEach((doc) => {
      const transaction = doc.data();
      transaction.id = doc.id;
      transactions.push(transaction);

      const transactionDate = transaction.date.toDate();
      const monthName = transactionDate.toLocaleString("default", {
        month: "short",
      });
      const shortYear = transactionDate.getFullYear().toString().slice(-2);
      const monthData = monthlyData.find(
        (month) => month.month === `${monthName} ${shortYear}`
      );

      if (monthData) {
        if (transaction.type === "income") {
          monthData.income += transaction.amount;
        } else if (transaction.type === "expense") {
          monthData.expense += transaction.amount;
        }
      }
    });

    const stats = monthlyData.flatMap((month) => [
      {
        value: month.income,
        label: month.month,
        spacing: scale(4),
        labelWidth: scale(46),
        frontColor: colors.primary,
      },
      { value: month.expense, frontColor: colors.rose },
    ]);

    return {
      success: true,
      data: {
        stats,
        transactions,
      },
    };
  } catch (error) {
    console.log("error fetching monthly stats", error);
    return { success: false, msg: error.message };
  }
};

export const fetchYearlyStats = async (uid) => {
  try {
    // будуємо запит
    const transactionQuery = query(
      collection(db, "transactions"),
      orderBy("date", "desc"),
      where("uid", "==", uid)
    );

    const querySnapshot = await getDocs(transactionQuery);
    const transactions = [];

    const firstTransaction = querySnapshot.docs.reduce((earliest, doc) => {
      const transactionDate = doc.data().date.toDate();
      return transactionDate < earliest ? transactionDate : earliest;
    }, new Date());

    const firstYear = firstTransaction.getFullYear();
    const currentYear = new Date().getFullYear();

    const yearlyData = getYearsRange(firstYear, currentYear);

    querySnapshot.forEach((doc) => {
      const transaction = doc.data();
      transaction.id = doc.id;
      transactions.push(transaction);

      const transactionYear = transaction.date.toDate().getFullYear();

      const yearData = yearlyData.find(
        (item) => item.year === transactionYear.toString()
      );

      if (yearData) {
        if (transaction.type === "income") {
          yearData.income += transaction.amount;
        } else if (transaction.type === "expense") {
          yearData.expense += transaction.amount;
        }
      }
    });

    const stats = yearlyData.flatMap((year) => [
      {
        value: year.income,
        label: year.year,
        spacing: scale(4),
        labelWidth: scale(35),
        frontColor: colors.primary,
      },
      { value: year.expense, frontColor: colors.rose },
    ]);

    return {
      success: true,
      data: {
        stats,
        transactions,
      },
    };
  } catch (error) {
    console.log("error fetching yearly stats", error);
    return { success: false, msg: error.message };
  }
};
