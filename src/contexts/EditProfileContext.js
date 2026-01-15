import React, { createContext, useContext, useCallback, useMemo, useEffect, useState } from 'react';
import { BottomSheetBackdrop, BottomSheetModal, BottomSheetScrollView, BottomSheetTextInput } from '@gorhom/bottom-sheet';
import { Alert, Dimensions, View } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import GlobalContext from 'contexts/GlobalContext';
import { Button, Icon, Text, makeStyles } from '@rneui/themed';
import { sharedStyles } from 'utils/SharedStyles';
import { getAuthUID, updateDisplayName, updateProfilePic } from 'api/auth';
import { TouchableOpacity } from 'react-native-gesture-handler';
import UserAvatar from 'components/UserAvatar';
import { deleteImage, uploadImage } from 'api/util';
import { DB } from 'utils/global';

export const EditProfileContext = createContext();

export const useEditProfile = () => useContext(EditProfileContext);

export const EditProfileProvider = ({ children }) =>
{
  const snapPoints = useMemo(() => ['80%'], []);
  const globals = useContext(GlobalContext);
  const shared = sharedStyles();
  const styles = useStyles();

  const [name, setName] = useState(globals.displayName || '');

  useEffect(() =>
  {
    const name = globals.displayName;
    setName(name?.trim() || '');
  },
  [globals.displayName, globals.uid]);

  const pickImage = async () => {
    if(!getAuthUID())
    {
      globals.alert("error", "Not logged in", "Please login first.");
      return;
    }
    let result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsMultipleSelection: false,
      allowsEditing: true,
      selectionLimit: 1,
      quality: 0.7,
    });
    const old_photo = globals.profilePic;

    try
    {
      if (!result?.canceled && result?.assets?.length)
      {
        // optimistic update
        globals.setProfilePic(result.assets[0].uri);

        const url = await uploadImage(result.assets[0].uri, getAuthUID(), DB.profile_pics);
        if (url)
        {
          await updateProfilePic(url);
          await deleteImage(old_photo);
          console.log('Successfully set new avatar and deleted the old one');
        }
      }
    } catch (error) {
      // rollback
      globals.setProfilePic(old_photo);
      console.error(error);
    }
  };

  const onPressAvatar = () => {
    Alert.alert('Change profile picture', '', [
      {
        text: 'Cancel',
        style: 'cancel',
      },
      {
        text: 'Delete current picture',
        style: 'destructive',
        onPress: () =>
        {
          if(!getAuthUID())
          {
            globals.alert("error", "Not logged in", "Please login first.");
          }
          else if(globals.profilePic)
          {
            deleteImage(globals.profilePic);
            globals.setProfilePic('');
            updateProfilePic('');
          }
        },
      },
      {
        text: 'Select from library',
        style: 'default',
        onPress: pickImage,
      }
    ]);
  };

  const onPressSave = () =>
  {
    if(!getAuthUID())
    {
      globals.alert("error", "Not logged in", "Please login first.");
      return;
    }
    if(name && name !== globals.displayName)
    {
      updateDisplayName(name);
      globals.setDisplayName(name);
      globals.hideProfileSheet();
    }
  };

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
    <EditProfileContext.Provider
      value={{
      }}
    >
      {children}
      <BottomSheetModal
        index={0}
        snapPoints={snapPoints}
        ref={globals.profileSheetRef}
        animateOnMount={true}
        enableDynamicSizing={true}
        enablePanDownToClose={true}
        handleComponent={() => null}
        keyboardBehavior='extend'
        keyboardBlurBehavior='restore'
        android_keyboardInputMode='adjustResize'
        maxDynamicContentSize={Dimensions.get('window').height * 0.90}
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
          contentContainerStyle={{flexGrow: 1, padding: 0, alignItems: 'center'}}
        >
          <View style={styles.header}>
            <Text style={styles.headerText}>Edit Profile</Text>
            <Button
              type='clear'
              onPress={() => globals.hideProfileSheet()}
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
          <View style={{alignItems: 'flex-end'}}>
            <TouchableOpacity onPress={onPressAvatar}>
              <UserAvatar
                size={40}
                uri={globals.profilePic}
                name={globals.displayName}
                style={styles.avatarStyle}
              />
            </TouchableOpacity>
            <Icon
              size={14}
              type='ionicon'
              name='create-outline'
              color={shared.primary.color}
              onPress={onPressAvatar}
            />
          </View>
          <View style={{padding: 15, alignSelf: 'stretch'}}>
            <Text style={{fontSize: 18, fontWeight: '500'}}>Change Name</Text>
            <BottomSheetTextInput
              value={name}
              style={styles.nameInput}
              cursorColor={shared.primary.color}
              selectionColor={shared.primary.color}
              onChangeText={text => setName(text || '')}
            />
            <Button
              radius={10}
              title="Save"
              disabledStyle={{backgroundColor: shared.listItem.color}}
              containerStyle={{alignSelf: 'center'}}
              onPress={() => onPressSave()}
            />
          </View>
        </BottomSheetScrollView>
      </BottomSheetModal>
    </EditProfileContext.Provider>
  );
};

const useStyles = makeStyles(theme => ({
  header: {
    margin: 15,
    paddingBottom: 10,
    flexDirection: 'row',
    alignSelf: 'stretch',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerText: {
    fontSize: 20,
    fontWeight: '500',
    alignSelf: 'center',
  },
  avatarStyle: {
    width: 80,
    height: 80,
    alignSelf: 'center',
  },
  nameInput: {
    padding: 15,
    borderWidth: 1,
    borderRadius: 10,
    marginVertical: 15,
    borderColor: theme.colors.grey4,
    backgroundColor: theme.colors.list_item,
  },
}));
