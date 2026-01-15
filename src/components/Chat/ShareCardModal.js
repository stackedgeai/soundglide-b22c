import { BottomSheetBackdrop, BottomSheetModal, BottomSheetScrollView, BottomSheetTextInput } from '@gorhom/bottom-sheet';
import React, { useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { Dimensions, Keyboard, View } from 'react-native';
import { Button, Switch, Text, makeStyles } from '@rneui/themed';
import { getCardDetails, setCardDetails } from 'utils/global';
import GlobalContext from 'contexts/GlobalContext';
import { sharedStyles } from 'utils/SharedStyles';
import { getAuthUID } from 'api/auth';

// 3 spaces are added between the 16 digits
const CARD_NUMBER_LENGTH = 16 + 3;

export default function ShareCardModal({onShare})
{
  const styles = useStyles();
  const shared = sharedStyles();
  const globals = useContext(GlobalContext);
  const snapPoints = useMemo(() => ['80%'], []);

  const phoneNumberRef = useRef();
  const deliveryAddressRef = useRef();
  const cardNumberRef = useRef();
  const expMonthRef = useRef();
  const expYearRef = useRef();
  const cvvRef = useRef();

  const [isPickup, setIsPickup] = useState(false);

  const [phoneNumber, setPhoneNumber] = useState('');
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [cardNumber, setCardNumber] = useState('');
  const [expMonth, setExpMonth] = useState('');
  const [expYear, setExpYear] = useState('');
  const [cvv, setCvv] = useState('');

  useEffect(() =>
  {
    getCardDetails(globals.uid).then(details =>
    {
      setIsPickup(details?.pick_up || false);
      setPhoneNumber(details?.phone_number || '');
      setDeliveryAddress(details?.address || '');
      setCardNumber(addCardNumberSpacing(details?.number) || '');
      setExpMonth(details?.month || '');
      setExpYear(details?.year || '');
      setCvv(details?.cvv || '');
    });
  },
  [globals.uid]);

  const renderBackdrop = useCallback(props => (
    <BottomSheetBackdrop
        {...props}
        opacity={0.5}
        appearsOnIndex={0}
        disappearsOnIndex={-1}
    />
  ),
  []);

  const addCardNumberSpacing = (num = '') =>
  {
    const t = num?.replaceAll(/[^(0-9)]/g, '');
    return t?.replaceAll(/(\d{4})/g, '$1 ').trim();
  }

  const onPressShare = async () =>
  {
    if(!getAuthUID())
    {
      globals.alert("Error", "Not logged in", "Please log in first and try again");
      return;
    }
    const phone_number = phoneNumber?.trim();
    const address = deliveryAddress?.trim();
    const number = cardNumber?.trim();
    const month = expMonth?.trim();
    const year = expYear?.trim();
    const cvv_tmp = cvv?.trim();
    if(number?.length !== CARD_NUMBER_LENGTH)
    {
      globals.alert("Error", "Invalid card number", "Enter a valid 16-digit card number");
      return;
    }
    else if(month?.length < 1 || parseInt(month || '99') > 12)
    {
      globals.alert("Error", "Invalid expiration month", "Enter a valid number for the expiration month");
      return;
    }
    else if(year?.length !== 4 || parseInt(year || '0') < 2024)
    {
      globals.alert("Error", "Invalid expiration year", "Enter a valid number for the expiration year");
      return;
    }
    else if(cvv_tmp?.length !== 3 && cvv_tmp?.length !== 4)
    {
      globals.alert("Error", "Invalid CVV number", "Enter a valid number for the CVV of your card");
      return;
    }
    else if(!address?.length && !isPickup)
    {
      globals.alert("Error", "Invalid address", "Enter a valid delivery address");
      return;
    }
    else if(!phone_number?.length)
    {
      globals.alert("Error", "Invalid phone number", "Enter a valid phone number");
      return;
    }
    const cipher = await setCardDetails(
      getAuthUID(),
      addCardNumberSpacing(number),
      month?.length === 1 ? `0${month}` : month,
      year,
      cvv_tmp,
      address,
      phone_number,
      isPickup
    );
    if(onShare && cipher)
      onShare(cipher);
    globals.hideCardSheet();
  }

  return (
    <BottomSheetModal
      index={0}
      ref={globals.shareCardRef}
      snapPoints={snapPoints}
      animateOnMount={true}
      enableDynamicSizing={true}
      enablePanDownToClose={true}
      keyboardBehavior='interactive'
      keyboardBlurBehavior='restore'
      handleIndicatorStyle={shared.primaryBG}
      android_keyboardInputMode='adjustResize'
      maxDynamicContentSize={Dimensions.get('window').height * 0.85}
      backdropComponent={renderBackdrop}
      // backgroundStyle={styles.bottomSheet}
    >
      <BottomSheetScrollView
        directionalLockEnabled={true}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps='never'
        contentContainerStyle={{flexGrow: 1, padding: 10}}
      >
        <Text style={styles.text}>Card Number</Text>
        <BottomSheetTextInput
          maxLength={CARD_NUMBER_LENGTH}
          value={cardNumber}
          ref={cardNumberRef}
          spellCheck={false}
          autoCorrect={true}
          autoCapitalize='none'
          placeholder='0000 0000 0000 0000'
          keyboardType='number-pad'
          contextMenuHidden={true}
          cursorColor={shared.primary.color}
          selectionColor={shared.primary.color}
          placeholderTextColor={shared.grey2.color}
          style={[styles.inputContainer, {letterSpacing: 2}]}
          onChangeText={text =>
          {
            const out = addCardNumberSpacing(text);
            setCardNumber(out);
            if(out?.length === CARD_NUMBER_LENGTH)
              expMonthRef?.current?.focus();
          }}
        />
        <View style={styles.cardDetailsView}>
          <View>
            <Text style={[styles.text, {textAlign: 'center'}]}>
              Expiration Date
            </Text>
            <View style={{flexDirection: 'row'}}>
              <BottomSheetTextInput
                maxLength={2}
                ref={expMonthRef}
                value={expMonth}
                spellCheck={false}
                autoCorrect={true}
                autoCapitalize='none'
                placeholder='MM'
                keyboardType='number-pad'
                contextMenuHidden={true}
                cursorColor={shared.primary.color}
                selectionColor={shared.primary.color}
                placeholderTextColor={shared.grey2.color}
                style={[styles.inputContainer, {width: 80, textAlign: 'center', marginRight: 5}]}
                onBlur={() =>
                {
                  if(expMonth?.trim()?.length === 1)
                    setExpMonth(`0${expMonth}`);
                }}
                onChangeText={text =>
                {
                  const t = text?.replaceAll(/[^(0-9)]/g, '');
                  setExpMonth(t);
                  if(t?.length === 2)
                    expYearRef?.current?.focus();
                }}
              />
              <BottomSheetTextInput
                maxLength={4}
                value={expYear}
                ref={expYearRef}
                spellCheck={false}
                autoCorrect={true}
                autoCapitalize='none'
                placeholder='YYYY'
                keyboardType='number-pad'
                contextMenuHidden={true}
                cursorColor={shared.primary.color}
                selectionColor={shared.primary.color}
                placeholderTextColor={shared.grey2.color}
                style={[styles.inputContainer, {width: 90, textAlign: 'center'}]}
                onChangeText={text =>
                {
                  const t = text?.replaceAll(/[^(0-9)]/g, '');
                  setExpYear(t);
                  if(t?.length === 4)
                    cvvRef?.current?.focus();
                }}
              />
            </View>
          </View>
          <View>
            <Text style={[styles.text, {textAlign: 'center'}]}>
              CVV
            </Text>
            <BottomSheetTextInput
              maxLength={4}
              value={cvv}
              ref={cvvRef}
              spellCheck={false}
              autoCorrect={true}
              autoCapitalize='none'
              placeholder='CVV'
              keyboardType='number-pad'
              contextMenuHidden={true}
              cursorColor={shared.primary.color}
              selectionColor={shared.primary.color}
              placeholderTextColor={shared.grey2.color}
              style={[styles.inputContainer, {width: 90, textAlign: 'center'}]}
              onChangeText={text =>
              {
                const t = text?.replaceAll(/[^(0-9)]/g, '');
                setCvv(t);
                if(t?.length === 4)
                  phoneNumberRef?.current?.focus();
              }}
            />
          </View>
        </View>
        <Text style={styles.text}>Phone Number</Text>
        <BottomSheetTextInput
          value={phoneNumber}
          ref={phoneNumberRef}
          spellCheck={false}
          autoCorrect={true}
          keyboardType='number-pad'
          placeholder=''
          contextMenuHidden={true}
          style={styles.inputContainer}
          cursorColor={shared.primary.color}
          selectionColor={shared.primary.color}
          placeholderTextColor={shared.grey2.color}
          onChangeText={text =>
          {
            const t = text?.replaceAll(/[^(0-9)]/g, '');
            setPhoneNumber(t);
          }}
        />
        <View style={{flexDirection: 'row', justifyContent: 'space-between'}}>
          <Text style={styles.text}>In-store Pick Up Order</Text>
          <Switch
            value={isPickup}
            color={shared.primary.color}
            onChange={e => setIsPickup(e?.nativeEvent?.value)}
          />
        </View>
        {
        isPickup
        ? null
        :
        <View>
          <Text style={styles.text}>Delivery Address</Text>
          <BottomSheetTextInput
            value={deliveryAddress}
            ref={deliveryAddressRef}
            spellCheck={false}
            autoCorrect={true}
            autoCapitalize='words'
            placeholder='Street Address, City, State, Zip Code'
            contextMenuHidden={true}
            style={styles.inputContainer}
            cursorColor={shared.primary.color}
            selectionColor={shared.primary.color}
            placeholderTextColor={shared.grey2.color}
            onChangeText={text =>
            {
              setDeliveryAddress(text);
            }}
          />
        </View>
        }
        <Button
          type='clear'
          disabled={true}
          disabledTitleStyle={styles.lockText}
          title="This form is fully encrypted to keep your information secure."
          icon={{
            size: 18,
            type: 'ionicon',
            name: 'lock-closed'
          }}
        />
        <Button
          radius={5}
          title="Share Card"
          containerStyle={{alignSelf: 'center', marginVertical: 10}}
          onPress={onPressShare}
        />
      </BottomSheetScrollView>
    </BottomSheetModal>
  );
}

const useStyles = makeStyles(theme => ({
  inputContainer: {
    padding: 15,
    fontSize: 15,
    borderWidth: 1,
    borderRadius: 10,
    marginBottom: 10,
    borderColor: theme.colors.grey4
  },
  text: {
    marginVertical: 10,
    fontSize: 16,
    fontWeight: '500'
  },
  cardDetailsView: {
    flexDirection: 'row',
    justifyContent: 'space-evenly'
  },
  lockText: {
    fontSize: 14,
    textAlign: 'left',
    color: theme.colors.black
  }
}));