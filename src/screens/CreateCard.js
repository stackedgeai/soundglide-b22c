/* eslint-disable react/display-name */
import { widthPercentageToDP as wp, heightPercentageToDP as hp } from 'react-native-responsive-screen';
import React, { forwardRef, useCallback, useContext, useRef, useState } from 'react';
import { Alert, Keyboard, Linking, Platform, View } from 'react-native';
import { Button, CheckBox, Image, Input, Text, makeStyles } from '@rneui/themed';
import { sharedStyles } from 'utils/SharedStyles';
import ImagePicker from 'react-native-image-crop-picker';
import DropDownPicker from 'react-native-dropdown-picker';
import { SafeAreaView } from 'react-native-safe-area-context';
import DateTimePickerModal from "react-native-modal-datetime-picker";
import { KeyboardAwareScrollView } from 'react-native-keyboard-aware-scroll-view';
import { STATES, deleteImage, formatDate, formatTime, toDate, uploadImage } from 'api/util';
import GlobalContext from 'contexts/GlobalContext';
import { createCard, deleteCard, newCardId } from 'api/card';
import { Timestamp } from 'firebase/firestore';
import { DB } from 'utils/global';

const TYPES = [
    {label: 'Promotion', value: 'promotion'},
    {label: 'Event', value: 'event'}
];
const INITIAL_TYPE = TYPES[0];
const SEPARATOR = 15;

export default function CreateCard({route, navigation})
{
    const styles = useStyles();
    const shared = sharedStyles();
    const globals = useContext(GlobalContext);

    const card = route?.params?.card;

    const titleRef = useRef(null);
    const ticketsRef = useRef(null);
    const priceRef = useRef(null);
    const dateFromRef = useRef(null);
    const dateToRef = useRef(null);
    const timeFromRef = useRef(null);
    const timeToRef = useRef(null);
    const streetRef = useRef(null);
    const cityRef = useRef(null);
    const zipcodeRef = useRef(null);

    const [items, setItems] = useState(TYPES);
    const [typeSelectOpen, setTypeSelectOpen] = useState(false);
    const [type, setType] = useState(card?.type || INITIAL_TYPE.value);

    const [uploading, setUploading] = useState(false);
    const [deleting, setDeleting] = useState(false);

    const [dateFrom, setDateFrom] = useState(toDate(card?.startsAt) || '');
    const [dateTo, setDateTo] = useState(toDate(card?.endsAt) || '');
    const [timeFrom, setTimeFrom] = useState(toDate(card?.startsAt) || '');
    const [timeTo, setTimeTo] = useState(toDate(card?.endsAt) || '');
    const [title, setTitle] = useState(card?.title || '');
    const [price, setPrice] = useState(card?.price || '');
    const [isFree, setIsFree] = useState(card?.isFree || false);
    const [image, setImage] = useState(card?.image || '');
    const [tickets, setTickets] = useState(card?.tickets || '');
    const [description, setDescription] = useState(card?.description || '');

    const [isDateFromModalVisible, setIsDateFromModalVisible] = useState(false);
    const [isDateToModalVisible, setIsDateToModalVisible] = useState(false);
    const [isTimeFromModalVisible, setIsTimeFromModalVisible] = useState(false);
    const [isTimeToModalVisible, setIsTimeToModalVisible] = useState(false);

    const [occurrence, setOccurrence] = useState(card?.occurrence || '');

    const [street, setStreet] = useState(card?.street || '');
    const [city, setCity] = useState(card?.city || '');
    const [state, setState] = useState(card?.state || '');
    const [zipcode, setZipcode] = useState(card?.zipcode || '');

    const [states, setStates] = useState(STATES);
    const [statePickerOpen, setStatePickerOpen] = useState(false);

    const showDateFromModal = () =>
    {
        Keyboard.dismiss();
        setIsDateFromModalVisible(true);
    }

    const showDateToModal = () =>
    {
        Keyboard.dismiss();
        setIsDateToModalVisible(true);
    }

    const showTimeFromModal = () =>
    {
        Keyboard.dismiss();
        setIsTimeFromModalVisible(true);
    }

    const showTimeToModal = () =>
    {
        Keyboard.dismiss();
        setIsTimeToModalVisible(true);
    }

    const handleDateConfirm = date =>
    {
        if(!date)
            return;
        const d = new Date(date);
        if(isDateFromModalVisible)
        {
            setDateFrom(d);
            setIsDateFromModalVisible(false);
        }
        else if(isDateToModalVisible)
        {
            setDateTo(d);
            setIsDateToModalVisible(false);
        }
    }

    const handleTimeConfirm = time =>
    {
        if(!time)
            return;
        const t = new Date(time);
        if(isTimeFromModalVisible)
        {
            setTimeFrom(t);
            setIsTimeFromModalVisible(false);
        }
        else if(isTimeToModalVisible)
        {
            setTimeTo(t);
            setIsTimeToModalVisible(false);
        }
    }

    const selectImage = () =>
    {
        ImagePicker.openPicker({
            width: 400,
            height: 300,
            cropping: true,
            forceJpg: true,
            mediaType: 'photo',
            compressImageQuality: Platform.select({ios: 0.2, android: 0.5})
        }).then(image =>
        {
            console.log(image);
            setImage(image?.path);
        }).catch(e =>
        {
            if(e?.code === "E_PICKER_CANCELLED")
            {
                console.log("User cancelled library selection.");
            }
            else if(e?.code === "E_NO_LIBRARY_PERMISSION")
            {
                Alert.alert("Permission Error",
                    "Please allow access to photo library",
                    [{text: "OK", onPress: () => Linking.openSettings()}]);
            }
        });
    }

    const combineDate = (date, time) =>
    {
        const d = new Date(new Date(date).getTime());
        const t = new Date(new Date(time).getTime());
        d.setHours(t.getHours());
        d.setMinutes(t.getMinutes());
        d.setSeconds(0, 0);
        return d;
    }

    const formatCardData = async () =>
    {
        const id = card?.id || newCardId();
        var image_url = '';
        // refers to local image
        if(image?.length && !image?.startsWith('http'))
        {
            image_url = await uploadImage(image, id, DB.cards);
        }
        else if(image?.length)
        {
            image_url = image;
        }
        if(card?.image?.startsWith('http'))
        {
            await deleteImage(card?.image);
        }
        const startAt = combineDate(dateFrom, timeFrom);
        const endsAt = combineDate(dateTo, timeTo);

        return {
            id: id,
            card_id: id,

            type: type,
            title: title,
            image: image_url,

            business: route?.params?.business_id,
            business_id: route?.params?.business_id,

            registered_users: [],

            street: street,
            city: city,
            state: state,
            zipcode: zipcode,

            createdAt: Date.now(),
            startsAt: Timestamp.fromDate(startAt),
            endsAt: Timestamp.fromDate(endsAt),

            occurrence: occurrence,
            description: description,

            price: price,
            isFree: isFree,
            tickets: tickets,
            priceValue: parseFloat(price || '0') || 0,
            ticketsValue: parseInt(tickets || '0') || 0,
        };
    }

    const onPressSubmit = async () =>
    {
        if(!title?.length)
        {
            titleRef?.current?.shake();
            globals.alert("error", "Title is empty", "Please enter a valid title");
            return;
        }
        if(!tickets?.length)
        {
            ticketsRef?.current?.shake();
            globals.alert("error", "Invalid number of tickets", "Enter a number for available tickets");
            return;
        }
        if(!dateFrom)
        {
            // dateFromRef?.current?.shake();
            globals.alert("error", "Start date is invalid", "Pick a date for the start date");
            return;
        }
        if(!dateTo)
        {
            // dateToRef?.current?.shake();
            globals.alert("error", "End date is invalid", "Pick a date for the end date");
            return;
        }
        if(!street?.length)
        {
            streetRef?.current?.shake();
            globals.alert("error", "Street value is empty", "Enter an address for the street");
            return;
        }
        if(!city?.length)
        {
            cityRef?.current?.shake();
            globals.alert("error", "City value is empty", "Enter a value for the city");
            return;
        }
        if(!zipcode?.length)
        {
            zipcodeRef?.current?.shake();
            globals.alert("error", "Zip code value is empty", "Enter a value for the zip code");
            return;
        }
        if(!state?.length)
        {
            globals.alert("error", "State is not selected", "Select a state for the address");
            return;
        }
        if((!price?.length || !parseFloat(price)) && !isFree)
        {
            priceRef?.current.shake();
            globals.alert("error", "Price is not set", "Enter a valid price or mark it as free");
            return;
        }
        setUploading(true);
        const data = await formatCardData();
        const out = await createCard(data, route?.params?.card?.id);
        setUploading(false);
        console.log(out);
        if(out)
        {
            globals.alert("success", "Success", "The card was successfully created.");
            navigation.goBack();
        }
        else
            globals.alert("error", "Error", "Failed to create card, please try again later.");
    }

    const onPressTrash = () =>
    {
        if(card?.id)
        {
            Alert.alert("Delete?", "Are you sure you want to delete this card?", [
                {
                    text: "No",
                    style: "default"
                },
                {
                    text: "Yes",
                    style: "destructive",
                    onPress: () =>
                    {
                        setDeleting(true);
                        deleteCard(card?.id).finally(() =>
                        {
                            if(card?.image?.startsWith('http'))
                            {
                                deleteImage(card?.image);
                            }
                            setDeleting(false);
                            navigation.goBack();
                        });
                    }
                }
            ]);
        }
    }

    const SingleLineInput = useCallback(forwardRef(({
        value, setValue, icon,
        onBlur = null,
        onFocus = null,
        onPress = null,
        width = '100%',
        maxLength = 100,
        placeholder = '',
        disabled = false,
        keyboardType = 'default',
    }, ref) => (
        <Input
            ref={ref}
            value={value}
            maxLength={maxLength}
            disabled={disabled}
            rightIcon={icon}
            multiline={false}
            spellCheck={false}
            autoCorrect={true}
            autoCapitalize='sentences'
            contextMenuHidden={true}
            placeholder={placeholder}
            keyboardType={keyboardType}
            cursorColor={shared.primary.color}
            selectionColor={shared.primary.color}
            placeholderTextColor={shared.grey2.color}
            inputContainerStyle={styles.inputContainer}
            inputStyle={{fontSize: styles.inputContainer.fontSize}}
            disabledInputStyle={{fontSize: styles.inputContainer.fontSize, opacity: 1}}
            containerStyle={{paddingHorizontal: 0, marginHorizontal: 0, width: width}}
            errorStyle={{display: 'none'}}
            onBlur={() => onBlur && onBlur()}
            onFocus={() => onFocus && onFocus()}
            onPressOut={() => onPress && onPress()}
            onChangeText={text =>
            {
                if(setValue)
                    setValue(text);
            }}
        />
    )), []);

    const MultiLineInput = useCallback(({value, setValue, maxLength = 500}) => (
        <Input
            value={value}
            maxLength={maxLength}
            multiline={true}
            spellCheck={false}
            autoCorrect={true}
            autoCapitalize='sentences'
            placeholder='Description'
            contextMenuHidden={true}
            cursorColor={shared.primary.color}
            selectionColor={shared.primary.color}
            placeholderTextColor={shared.grey2.color}
            inputContainerStyle={{borderBottomWidth: 0}}
            inputStyle={{fontSize: styles.inputContainer.fontSize, maxHeight: hp(30)}}
            containerStyle={{paddingHorizontal: 0, marginHorizontal: 0}}
            style={[styles.inputContainer, {paddingTop: 15, paddingBottom: 15}]}
            errorStyle={{display: 'none'}}
            onChangeText={text =>
            {
                if(setValue)
                    setValue(text);
            }}
        />
    ), []);

    const OutlineButton = ({title, icon, width, selected = false, highlighted = false, hidden = false, onPress = null}) => (
        <Button
            radius={10}
            icon={icon}
            title={title}
            type='outline'
            iconRight={true}
            disabled={hidden}
            onPress={() => onPress && onPress()}
            activeOpacity={onPress ? 0.5 : 1}
            buttonStyle={[styles.inputContainer, {
                width: width,
                paddingVertical: 0,
                backgroundColor: selected ? shared.success.color : 'transparent',
                borderWidth: hidden || selected ? 0 : styles.inputContainer.borderWidth
            }]}
            titleStyle={{
                flex: 1,
                textAlign: 'left',
                fontSize: styles.inputContainer.fontSize,
                fontWeight: selected ? '500' : '400',
                color: selected
                    ? shared.white.color
                    : (highlighted ? shared.black.color : shared.grey2.color)
            }}
        />
    );

    return (
        <SafeAreaView style={styles.container} edges={['top', 'left', 'right']}>
            <View style={styles.headerRow}>
                <Button
                    type='clear'
                    onPress={() => navigation.goBack()}
                    buttonStyle={{paddingHorizontal: 5, paddingVertical: 0}}
                    icon={{size: 30, type: 'ionicon', name: 'chevron-back', color: shared.black.color}}
                />
                <View style={{flex: 1, alignItems: 'center', justifyContent: 'center'}}>
                    <Text style={styles.title}></Text>
                </View>
                <Button
                    type='clear'
                    disabled={!card}
                    loading={deleting}
                    onPress={onPressTrash}
                    disabledStyle={{display: 'none'}}
                    buttonStyle={{paddingHorizontal: 5, paddingVertical: 0}}
                    icon={{size: 24, type: 'ionicon', name: 'trash', color: shared.error.color}}
                />
            </View>
            <KeyboardAwareScrollView
                extraHeight={90}
                extraScrollHeight={20}
                enableOnAndroid={true}
                directionalLockEnabled={true}
                enableResetScrollToCoords={true}
                // resetScrollToCoords={{x: 0, y: 0}}
                keyboardDismissMode='interactive'
                keyboardShouldPersistTaps='handled'
                showsVerticalScrollIndicator={false}
                contentContainerStyle={styles.contentContainer}
            >
                <DropDownPicker
                    value={type}
                    items={items}
                    setValue={setType}
                    setItems={setItems}
                    open={typeSelectOpen}
                    setOpen={setTypeSelectOpen}
                    dropDownDirection='BOTTOM'
                    placeholder='Choose card type:'
                    inputContainerStyle={styles.inputContainer}
                    dropDownContainerStyle={styles.listContainer}
                    searchPlaceholderTextColor={shared.grey2.color}
                    textStyle={{fontSize: styles.inputContainer.fontSize}}
                    style={{borderColor: styles.inputContainer.borderColor}}
                />

                <View style={{height: SEPARATOR}} />

                <SingleLineInput
                    ref={titleRef}
                    value={title}
                    setValue={setTitle}
                    placeholder='Title'
                />

                <View style={{height: SEPARATOR}} />

                <MultiLineInput
                    value={description}
                    setValue={setDescription}
                />

                <View style={{height: SEPARATOR}} />
                {
                !image
                ?
                <OutlineButton
                    width='100%'
                    // disabled={true}
                    onPress={selectImage}
                    title="Upload image"
                    icon={{size: 20, type: 'feather', name: 'paperclip', color: shared.primary.color}}
                />
                :
                <View>
                    <Image
                        resizeMode='cover'
                        style={styles.coverImage}
                        source={{uri: image, cache: 'force-cache'}}
                        placeholderStyle={{backgroundColor: 'transparent'}}
                    />
                    <Button
                        radius={50}
                        onPress={() => setImage(null)}
                        icon={{type: 'feather', name: 'x', color: shared.primary.color}}
                        containerStyle={{position: 'absolute', top: 10, right: 10}}
                        buttonStyle={{
                            width: 40,
                            height: 40,
                            paddingVertical: 0,
                            paddingHorizontal: 0,
                            backgroundColor: shared.white.color
                        }}
                    />
                </View>
                }

                <View style={{height: SEPARATOR}} />

                <SingleLineInput
                    ref={ticketsRef}
                    maxLength={5}
                    value={tickets}
                    setValue={setTickets}
                    keyboardType='number-pad'
                    placeholder='Available Tickets'
                />

                <View style={{height: SEPARATOR}} />

                <View style={{flexDirection: 'row', justifyContent: 'space-between'}}>
                    <SingleLineInput
                        ref={priceRef}
                        value={price}
                        maxLength={8}
                        width={wp(35)}
                        setValue={setPrice}
                        placeholder='Price'
                        keyboardType='decimal-pad'
                        icon={{size: 20, type: 'feather', name: 'dollar-sign', color: shared.primary.color}}
                        onBlur={() =>
                        {
                            if(!parseFloat(price?.trim()) || 0)
                                setIsFree(true);
                            setPrice(c => c?.trim()
                                ? (parseFloat(c.trim()) || 0).toFixed(2)
                                : ''
                            );
                        }}
                        onFocus={() =>
                        {
                            setIsFree(false);
                        }}
                    />
                    <OutlineButton
                        title="Free"
                        width={wp(25)}
                        selected={isFree}
                        onPress={() =>
                        {
                            if(!isFree)
                                setPrice('');
                            Keyboard.dismiss();
                            setIsFree(curr => !curr);
                        }}
                    />
                    <OutlineButton hidden width={wp(25)} />
                </View>

                <View style={{height: SEPARATOR}} />

                <View style={{flexDirection: 'row', justifyContent: 'space-between'}}>
                    <OutlineButton
                        title={dateFrom ? `${formatDate(dateFrom)} - \n${formatDate(dateTo)}` : "Date"}
                        width={wp(35)}
                        highlighted={dateFrom}
                        icon={{size: 20, type: 'feather', name: 'calendar', color: shared.primary.color}}
                    />
                    <OutlineButton
                        // ref={dateFromRef}
                        title={dateFrom ? `${formatDate(dateFrom)}` : 'From'}
                        width={wp(25)}
                        // disabled={true}
                        // placeholder='From'
                        highlighted={dateFrom}
                        onPress={showDateFromModal}
                        icon={dateFrom ? null : {size: 20, type: 'feather', name: 'chevron-down', color: shared.black.color}}
                    />
                    <OutlineButton
                        // ref={dateToRef}
                        title={dateTo ? `${formatDate(dateTo)}` : 'To'}
                        width={wp(25)}
                        // disabled={true}
                        // placeholder='To'
                        highlighted={dateTo}
                        onPress={showDateToModal}
                        icon={dateTo ? null : {size: 20, type: 'feather', name: 'chevron-down', color: shared.black.color}}
                    />
                </View>

                <View style={{height: SEPARATOR}} />

                <View style={{flexDirection: 'row', justifyContent: 'space-between'}}>
                    <OutlineButton
                        title={timeFrom ? `${formatTime(timeFrom)} - \n${formatTime(timeTo)}` : "Time"}
                        width={wp(35)}
                        highlighted={timeFrom}
                        icon={{size: 20, type: 'feather', name: 'clock', color: shared.primary.color}}
                    />
                    <OutlineButton
                        // ref={timeFromRef}
                        title={timeFrom ? `${formatTime(timeFrom)}` : 'From'}
                        width={wp(25)}
                        // disabled={true}
                        // placeholder='From'
                        highlighted={timeFrom}
                        onPress={showTimeFromModal}
                        icon={timeFrom ? null : {size: 20, type: 'feather', name: 'chevron-down', color: shared.black.color}}
                    />
                    <OutlineButton
                        // ref={timeToRef}
                        title={timeTo ? `${formatTime(timeTo)}` : 'To'}
                        width={wp(25)}
                        // disabled={true}
                        // placeholder='To'
                        highlighted={timeTo}
                        onPress={showTimeToModal}
                        icon={timeFrom ? null : {size: 20, type: 'feather', name: 'chevron-down', color: shared.black.color}}
                    />
                </View>

                <Text style={{color: shared.grey2.color, fontSize: 12, marginTop: 5}}>
                    {"If the event is running all day, don't select the times."}
                </Text>

                <View style={{flexDirection: 'row', justifyContent: 'space-evenly'}}>
                    <CheckBox
                        iconRight
                        title="Weekly"
                        checked={occurrence === 'weekly'}
                        checkedColor={shared.primary.color}
                        uncheckedColor={shared.grey2.color}
                        textStyle={{color: shared.grey2.color, fontWeight: '500'}}
                        onPress={() => setOccurrence(curr => curr === 'weekly' ? '' : 'weekly')}
                    />
                    <CheckBox
                        iconRight
                        title="Monthly"
                        checked={occurrence === 'monthly'}
                        checkedColor={shared.primary.color}
                        uncheckedColor={shared.grey2.color}
                        textStyle={{color: shared.grey2.color, fontWeight: '500'}}
                        onPress={() => setOccurrence(curr => curr === 'monthly' ? '' : 'monthly')}
                    />
                </View>

                <SingleLineInput
                    ref={streetRef}
                    value={street}
                    setValue={setStreet}
                    placeholder='Street'
                />

                <View style={{height: SEPARATOR}} />

                <View style={{flexDirection: 'row', justifyContent: 'space-between'}}>
                    <SingleLineInput
                        ref={cityRef}
                        value={city}
                        width={wp(35)}
                        setValue={setCity}
                        placeholder='City'
                    />
                    <DropDownPicker
                        open={statePickerOpen}
                        value={state}
                        items={states}
                        setValue={setState}
                        setItems={setStates}
                        setOpen={setStatePickerOpen}
                        // renderListItem={(props) => <Text {...props} style={styles.stateText}>{props?.value}</Text>}
                        placeholder='State'
                        dropDownDirection='TOP'
                        containerStyle={{width: wp(25)}}
                        inputContainerStyle={styles.inputContainer}
                        dropDownContainerStyle={styles.listContainer}
                        placeholderStyle={{color: shared.grey2.color}}
                        searchPlaceholderTextColor={shared.grey2.color}
                        textStyle={{fontSize: styles.inputContainer.fontSize}}
                        style={{borderColor: styles.inputContainer.borderColor}}
                    />
                    <SingleLineInput
                        ref={zipcodeRef}
                        maxLength={5}
                        width={wp(25)}
                        value={zipcode}
                        setValue={setZipcode}
                        placeholder='Zip Code'
                        keyboardType='number-pad'
                    />
                </View>

                <Button
                    radius={10}
                    title="Share"
                    loading={uploading}
                    onPress={onPressSubmit}
                    buttonStyle={{height: 50}}
                    titleStyle={{fontSize: 18}}
                    containerStyle={styles.shareButton}
                />
            </KeyboardAwareScrollView>
            <DateTimePickerModal
                mode="date"
                isVisible={isDateFromModalVisible || isDateToModalVisible}
                onConfirm={handleDateConfirm}
                onCancel={() =>
                {
                    if(isDateFromModalVisible)
                        setIsDateFromModalVisible(false);
                    else if(isDateToModalVisible)
                        setIsDateToModalVisible(false);
                }}
            />
            <DateTimePickerModal
                mode="time"
                isVisible={isTimeFromModalVisible || isTimeToModalVisible}
                onConfirm={handleTimeConfirm}
                onCancel={() =>
                {
                    if(isTimeFromModalVisible)
                        setIsTimeFromModalVisible(false);
                    else if(isTimeToModalVisible)
                        setIsTimeToModalVisible(false);
                }}
            />
        </SafeAreaView>
    );
}

const useStyles = makeStyles(theme => ({
    container: {
        flex: 1,
        backgroundColor: theme.colors.background
    },
    contentContainer: {
        paddingTop: 15,
        paddingHorizontal: 15
    },
    headerRow: {
        flexDirection: 'row',
        justifyContent: 'space-between'
    },
    title: {
        fontSize: 20,
        textAlign: 'center',
    },
    inputContainer: {
        fontSize: 14,
        minHeight: 50,
        borderWidth: 1,
        borderRadius: 10,
        paddingHorizontal: 10,
        textAlignVertical: 'center',
        borderColor: theme.colors.grey2,
    },
    listContainer: {
        borderWidth: 1,
        overflow: 'hidden',
        borderColor: theme.colors.grey2,
    },
    shareButton: {
        width: wp(50),
        alignSelf: 'center',
        paddingTop: SEPARATOR*2,
        paddingBottom: SEPARATOR
    },
    coverImage: {
        height: 250,
        width: '100%',
        borderWidth: 1,
        borderRadius: 10,
        borderColor: theme.colors.grey2,
    },
    stateText: {
        fontSize: 14,
        marginVertical: 10
    }
}));