import React, { createContext, useContext, useCallback, useMemo, useEffect, useState } from 'react';
import { BottomSheetBackdrop, BottomSheetModal, BottomSheetScrollView } from '@gorhom/bottom-sheet';
import { Dimensions } from 'react-native';
import GlobalContext from 'contexts/GlobalContext';
import { Button, Icon, Text, makeStyles } from '@rneui/themed';
import { sharedStyles } from 'utils/SharedStyles';
import { getUserData } from 'api/auth';
import { getBusinesses } from 'api/firebase';
import { View } from 'react-native';

const ALL = 'All';

export const SearchFilterContext = createContext();

export const useSearchFilter = () => useContext(SearchFilterContext);

export const SearchFilterProvider = ({ children }) =>
{
  const snapPoints = useMemo(() => ['40%'], []);
  const globals = useContext(GlobalContext);
  const shared = sharedStyles();
  const styles = useStyles();

  const [businesses, setBusinesses] = useState([]);
  const [allBusinesses, setAllBusinesses] = useState([]);
  const [neighborhoods, setNeighborhoods] = useState([]);
  const [categories, setCategories] = useState([]);
  const [subcategories, setSubcategories] = useState([]);
  const [selectedCategories, setSelectedCategories] = useState([]);
  const [selectedSubcategory, setSelectedSubcategory] = useState(ALL);
  const [isFiltered, setIsFiltered] = useState(false);
  const [pickedNH, setPickedNH] = useState(null);

  useEffect(() =>
  {
    getUserData(globals.uid).then(user =>
    {
      getBusinesses().then(data =>
      {
        // const filtered = data?.filter(obj => obj?.company !== user?.company) || [];
        setIsFiltered(false);
        setBusinesses(data);
        setAllBusinesses(data);
        setCategories(getCategories(data, item => item?.category));
        setNeighborhoods(getNeighborhoods(data));
        setSubcategories([]);
      });
    });
  },
  [globals.uid]);

  useEffect(() =>
  {
    var out = getFilteredBusinesses();
    setBusinesses(out);
    setSubcategories(selectedCategories?.length ? getCategories(out, item => item?.hashtags) : []);
    setIsFiltered(pickedNH || selectedCategories?.length);
  },
  [pickedNH, selectedCategories]);

  const getFilteredBusinesses = () =>
  {
    var out = [...allBusinesses];
    if(pickedNH)
    {
      out = allBusinesses.filter((val, i) => formatTag(val?.neighborhood) === formatTag(pickedNH));
    }
    if(selectedCategories?.length)
    {
      out = out?.filter(item => selectedCategories?.includes(item?.category));
    }
    return out || [];
  }

  const getNeighborhoods = (data) =>
  {
    var out = [];
    var lookup = {};
    data?.map((val, i) =>
    {
      if(val?.neighborhood)
        lookup[formatTag(val?.neighborhood)] = val?.neighborhood;
    });
    for(var key in lookup)
    {
      if(lookup[key])
        out.push(lookup[key]);
    }
    return out;
  }

  const getCategories = (data, getField) =>
  {
    var out = [];
    var freq = {};
    var lookup = {};
    const countItem = (item) =>
    {
      if(item)
      {
        const str = formatTag(item);
        freq[str] = freq[str] ? freq[str] + 1 : 1;
        lookup[str] = item;
      }
    }
    data?.map((val, i) =>
    {
      const field = getField(val);
      if(Array.isArray(field))
        field.map(obj => countItem(obj));
      else
        countItem(field);
    });
    for(var key in lookup)
    {
      if(lookup[key])
        out.push(lookup[key]);
    }
    return [ALL, ...out.sort((a, b) => freq[formatTag(b)] - freq[formatTag(a)])];
  }

  const formatTag = (txt = '') =>
  {
    return txt?.trim()?.replaceAll(' ', '')?.toLowerCase();
  }

  const onSelectCategory = (name) =>
  {
    if(name === ALL)
      setSelectedCategories([]);
    else
    {
      setSelectedCategories(curr => curr?.includes(name)
        ? curr?.filter(item => item !== name)
        : [name, ...curr]
      );
      setSelectedSubcategory(ALL);
    }
  }

  const onSelectSubcategory = (name) =>
  {
    if(name?.length)
    {
      var out = getFilteredBusinesses();
      if(name === ALL)
        setBusinesses(out);
      else
        setBusinesses(out.filter(obj => obj?.hashtags?.includes(name)));
      setSelectedSubcategory(name);
    }
  }

  const clearCategories = () =>
  {
    setSelectedCategories([]);
    setSelectedSubcategory(ALL);
  }

  const renderBackdrop = useCallback(props => (
    <BottomSheetBackdrop
      {...props}
      opacity={0.5}
      appearsOnIndex={0}
      disappearsOnIndex={-1}
      onPress={() =>
      {
      }}
    />
  ),
  []);

  return (
    <SearchFilterContext.Provider
      value={{
        businesses,
        isFiltered,
        categories,
        subcategories,
        clearCategories,
        onSelectCategory,
        onSelectSubcategory,
        selectedCategories,
        selectedSubcategory
      }}
    >
      {children}
      <BottomSheetModal
        index={0}
        snapPoints={snapPoints}
        ref={globals.filterSheetRef}
        animateOnMount={true}
        enableDynamicSizing={true}
        enablePanDownToClose={true}
        handleComponent={() => null}
        keyboardBehavior='interactive'
        keyboardBlurBehavior='restore'
        android_keyboardInputMode='adjustResize'
        maxDynamicContentSize={Dimensions.get('window').height * 0.60}
        backdropComponent={renderBackdrop}
        onDismiss={() =>
        {
        }}
      >
        <BottomSheetScrollView
          bounces={false}
          directionalLockEnabled={true}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps='handled'
          contentContainerStyle={{flexGrow: 1, padding: 0}}
        >
          <View style={styles.header}>
            <Text style={styles.filtersText}>Filters</Text>
            <Button
              type='clear'
              onPress={() => globals.hideFilterSheet()}
              buttonStyle={{paddingVertical: 0, paddingHorizontal: 0}}
              containerStyle={{position: 'absolute', top: 0, right: 0}}
              icon={
                <Icon
                  name="close"
                  type='ionicon'
                  color={shared.black.color}
                />
              }
            />
          </View>
          <View style={{marginHorizontal: 15}}>
            <Text style={styles.neighborhoodsText}>Neighborhoods</Text>
            <View style={{flexDirection: 'row', flexWrap: 'wrap'}}>
              {neighborhoods.map((val, i) => (
                <Button
                  key={i}
                  title={val}
                  type={pickedNH === val ? 'solid' : 'outline'}
                  onPress={() => setPickedNH(curr => curr === val ? null : val)}
                  buttonStyle={[
                    styles.inactiveItem,
                    { borderColor: pickedNH === val ? 'transparent' : shared.grey2.color }
                  ]}
                  containerStyle={styles.inactiveItemContainer}
                  titleStyle={{
                    fontSize: 16,
                    fontWeight: '400',
                    color: pickedNH === val ? shared.white.color : shared.black.color
                  }}
                />
              ))}
            </View>
          </View>
        </BottomSheetScrollView>
      </BottomSheetModal>
    </SearchFilterContext.Provider>
  );
};

const useStyles = makeStyles(theme => ({
  header: {
    margin: 15,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center'
  },
  filtersText: {
    fontSize: 20,
    fontWeight: '500',
    alignSelf: 'center'
  },
  neighborhoodsText: {
    fontSize: 18,
    marginBottom: 5,
    fontWeight: '500',
    textAlign: 'left'
  },
  inactiveItem: {
    borderWidth: 1,
    borderRadius: 10,
    alignSelf: 'center',
    borderColor: theme.colors.grey3
  },
  inactiveItemContainer: {
    marginTop: 10,
    marginRight: 10,
    alignSelf: 'center',
  }
}));
