import { widthPercentageToDP as wp, heightPercentageToDP as hp } from 'react-native-responsive-screen';
import React, { useCallback, useContext, useEffect, useState } from 'react';
import { Button, Text, makeStyles } from '@rneui/themed';
import { sharedStyles } from 'utils/SharedStyles';
import { SafeAreaView } from 'react-native-safe-area-context';
import { FlatList, RefreshControl } from 'react-native-gesture-handler';
import { useIsFocused } from '@react-navigation/native';
import CardItem from 'components/CardItem';
import { View } from 'react-native';
import { getCardsByBusiness, getRegisteredCards } from 'api/card';
import { getAuthUID } from 'api/auth';
import GlobalContext from 'contexts/GlobalContext';
import { getBusiness } from 'api/firebase';

const SEPARATOR = 20;

export default function Cards({route, navigation})
{
    const styles = useStyles();
    const shared = sharedStyles();
    const isFocused = useIsFocused();
    const globals = useContext(GlobalContext);

    const [loading, setLoading] = useState(false);
    const [cards, setCards] = useState([]);
    const [business, setBusiness] = useState(null);

    const reloadData = () =>
    {
        if(route?.params?.business_id)
        {
            console.log("Loading card data");
            setLoading(true);
            getCardsByBusiness(route?.params?.business_id).then(data =>
            {
                if(data?.length)
                    setCards(data);
            })
            .finally(() => setLoading(false));
            getBusiness(route?.params?.business_id).then(data =>
            {
                if(data)
                    setBusiness(data);
            });
        }
        else if(route?.params?.my_cards)
        {
            console.log("Loading my card data");
            setLoading(true);
            getRegisteredCards(route?.params?.type).then(data =>
            {
            if(data?.length)
                setCards(data);
            })
            .finally(() => setLoading(false));
        }
    }

    const onRegistered = (card_id) =>
    {
        const user_id = getAuthUID();
        if(!card_id?.length || !user_id?.length)
            return;
        setCards(curr => curr.map(
            obj => obj?.id !== card_id
            ? obj
            : ({...obj, registered_users: [...(obj?.registered_users || []), user_id]})
        ));
    }

    const onUnregistered = (card_id) =>
    {
        const user_id = getAuthUID();
        if(!card_id?.length || !user_id?.length)
            return;
        setCards(curr => curr.map(
            obj => obj?.id !== card_id
            ? obj
            : ({...obj, registered_users: obj?.registered_users?.filter(tmp => tmp !== user_id)})
        ));
    }

    const getEmptyText = () =>
    {
        if(route?.params?.my_cards)
        {
            if(route?.params?.type === 'promotion')
                return "No claimed promotions yet";
            else if(route?.params?.type === 'event')
                return "Not registered to any events yet"
            return "Empty so far"
        }
        return "No cards created";
    }

    useEffect(() =>
    {
        if(isFocused)
            reloadData();
    }, [isFocused]);

    return (
        <SafeAreaView style={styles.container} edges={['top', 'left', 'right']}>
            <Button
                type='clear'
                onPress={() => navigation.goBack()}
                containerStyle={{alignSelf: 'flex-start'}}
                buttonStyle={{paddingHorizontal: 0, paddingVertical: 0}}
                icon={{size: 30, type: 'ionicon', name: 'chevron-back', color: shared.black.color}}
            />
            <FlatList
                data={cards}
                extraData={{cards: cards}}
                showsVerticalScrollIndicator={false}
                keyExtractor={(item, index) => item?.id}
                contentContainerStyle={styles.contentContainer}
                ItemSeparatorComponent={() => <View style={{height: SEPARATOR}} />}
                refreshControl={
                    <RefreshControl
                        refreshing={loading}
                        onRefresh={reloadData}
                        tintColor={shared.primary.color}
                    />
                }
                ListEmptyComponent={useCallback(() => (
                    loading ? null :
                    <View style={{flex: 1, alignItems: 'center', justifyContent: 'center'}}>
                        <Text style={styles.emptyText}>
                            {getEmptyText()}
                        </Text>
                    </View>
                ), [loading])}
                ListHeaderComponent={useCallback(() => (
                    route?.params?.my_cards ||
                    globals.user?.company !== business?.company &&
                    globals?.type !== 'admin'
                    ? null :
                    <Button
                        radius={10}
                        iconRight={true}
                        title="Create a card"
                        titleStyle={{fontSize: 18}}
                        buttonStyle={{height: 50, marginBottom: SEPARATOR}}
                        onPress={() => navigation.navigate("Create Card", {business_id: route?.params?.business_id})}
                        icon={{size: 20, type: 'ionicon', name: 'add', color: shared.white.color}}
                    />
                ), [business, globals.user, globals.type])}
                renderItem={useCallback(({item}) => (
                    <CardItem
                        item={item}
                        navigation={navigation}
                        onRegistered={() => onRegistered(item?.id)}
                        onUnregistered={() => onUnregistered(item?.id)}
                    />
                ), [])}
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
        flexGrow: 1,
        paddingTop: 15,
        paddingBottom: 40,
        paddingHorizontal: 15
    },
    emptyText: {
        fontSize: 18,
        width: wp(70),
        lineHeight: 30,
        paddingBottom: 50,
        textAlign: 'center',
    }
}));