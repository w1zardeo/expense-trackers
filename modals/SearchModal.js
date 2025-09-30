import { View, Alert, ScrollView, StyleSheet } from "react-native";
import { useState, useEffect } from "react";
import { useNavigation, useRoute } from "@react-navigation/native";
import ModalWrapper from "../components/ModalWrapper";
import Typo from "../components/Typo";
import Header from "../components/Header";
import BackButton from "../components/BackButton";
import Input from "../components/Input";
import ImageUpload from "../components/imageUpload";
import Button from "../components/Button";
import { useAuth } from "../contexts/authContext";
import { createOrUpdateWallet, deleteWallet } from "../services/walletService";
import { colors, spacingY, spacingX } from "../constants/theme";
import { verticalScale, scale } from "../utils/styling";
import { Ionicons } from "@expo/vector-icons";
import { limit, orderBy, Transaction, where } from "firebase/firestore";
import useFetchData from "../hooks/useFetchData";
import TransactionList from "../components/TransactionList";

function SearchModal() {
  const navigation = useNavigation();
  const { user, updateUserData } = useAuth();
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState('');

  const constraints = [
  where("uid", "==", user?.uid),
  orderBy("date", "desc"),
  limit(30),
];

 const {
    data: allTransactions,
    error,
    loading: transactionLoading,
  } = useFetchData("transactions", constraints);

  const filteredTransactions = allTransactions.filter((item) => {
    if (search.length > 1) {
        if (
            item.category?.toLowerCase()?.includes(search?.toLowerCase()) ||
            item.type?.toLowerCase()?.includes(search?.toLowerCase()) ||
            item.description?.toLowerCase()?.includes(search?.toLowerCase()) 
        ) {
            return true;
        }
        return false;
    }
    return true;
  })
  

  return (
    <ModalWrapper style={{backgroundColor: colors.neutral900}}>
      <View style={styles.container}>
        <Header
          title={"Search"}
          leftIcon={<BackButton />}
          style={{ marginBottom: spacingY._10 }}
        />

        <ScrollView contentContainerStyle={styles.form}>
          <View style={styles.inputContainer}>
            <Input
              placeholder="shoes..."
              value={search}
              placeholderTextColor={colors.neutral400}
              containerStyle={{backgroundColor: colors.neutral800}}
              onChangeText={(value) => setSearch(value)
              }
            />
          </View>

          <View>
            <TransactionList
            loading={transactionLoading}
            data={filteredTransactions}
            emptyListMessage="No transactions match your search keywoards"/>
          </View>
        </ScrollView>
      </View>
    </ModalWrapper>
  );
}

export default SearchModal;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: "space-between",
    paddingHorizontal: spacingY._20,
  },
  form: {
    gap: spacingY._30,
    marginTop: spacingY._15,
  },
  avatarContainer: {
    position: 'relative',
    alignItems: 'center'
  },
  inputContainer: {
    gap: spacingY._10,
  },
});
