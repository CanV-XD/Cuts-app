import React, { useState } from "react";

import {
  View,
} from "react-native";

import ModalCard from "../ui/ModalCard";
import ModalButton from "../ui/ModalButton";

import { modalStyles } from "../ui/modalStyles";


type Props = {
  visible: boolean;

  projectName: string;

  onCancel: () => void;

  onDelete: () => void;
};


export default function DeleteProjectModal({
  visible,
  projectName,
  onCancel,
  onDelete,
}: Props) {


  const [step, setStep] = useState(1);



  const closeModal = () => {

    setStep(1);

    onCancel();

  };



  const handleDelete = () => {


    if(step === 1){

      setStep(2);

      return;

    }


    setStep(1);

    onDelete();

  };



  return (

    <ModalCard

      visible={visible}

      title={
        step === 1
          ? "Delete Project?"
          : "Confirm Delete"
      }


      subtitle={
        step === 1

        ? `Are you sure you want to delete "${projectName}"?`

        : "This project and all its edits will be permanently removed."
      }

    >


      <View style={modalStyles.buttonRow}>


        <ModalButton

          title="Cancel"

          color="#555"

          onPress={closeModal}

        />



        <ModalButton

          title={
            step === 1
              ? "Delete"
              : "Delete Forever"
          }

          color="#D9534F"

          onPress={handleDelete}

        />


      </View>


    </ModalCard>

  );

}
