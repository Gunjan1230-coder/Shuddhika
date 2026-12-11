Model files (already placed in this package):

models/
  Onion_Model_1_Final.keras            <- Model 1 (MobileNetV2 classifier)
  saved_onion_model/
    mobilenet_feature_extractor.keras  <- Model 2, step 1
    scaler.pkl                         <- Model 2, step 2
    one_class_svm.pkl                  <- Model 2, step 3

Different location? Set MODEL1_PATH and/or MODEL2_DIR environment variables.
