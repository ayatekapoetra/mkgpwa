import {
  Box,
  Stack,
  Typography,
  FormControl,
  TextField,
  Autocomplete,
  InputAdornment,
} from "@mui/material";
import { useGetListMenu } from "api/menu";

const FilterMenu = ({
  value = "",
  label = "Menu",
  name = "menu_id",
  startAdornment = null,
  setData,
}) => {
  const { data: array, dataLoading } = useGetListMenu();

  if (dataLoading || !array) {
    return <div>Loading...</div>;
  }

  return (
    <Stack mt={2} justifyContent="flex-start" alignItems="flex-start">
      <FormControl fullWidth variant="outlined">
        <Autocomplete
          fullWidth
          options={array || []}
          value={array?.find((option) => option?.id == value) || null}
          onChange={(_, newValue) => {
            setData((prev) => ({ ...prev, [name]: newValue?.id || "" }));
          }}
          isOptionEqualToValue={(option, value) => option.id === value?.id}
          getOptionLabel={(option) => option.title || option.name || ""}
          sx={{ "& .MuiInputBase-root": { py: 0.9 } }}
          renderOption={(props, option) => (
            <li {...props} key={option.id}>
              <Box
                sx={{
                  display: "flex",
                  justifyContent: "space-between",
                  width: "100%",
                  pr: 1,
                }}
              >
                <Typography variant="body1" sx={{ fontWeight: 700 }}>
                  {option.title || option.name}
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  {option.url && option.url !== "#" ? option.url : ""}
                </Typography>
              </Box>
            </li>
          )}
          renderInput={(params) => {
            return (
              <TextField
                {...params}
                label={label}
                InputProps={{
                  ...params.InputProps,
                  startAdornment: startAdornment && (
                    <>
                      <InputAdornment position="start">
                        {startAdornment}
                      </InputAdornment>
                      {params.InputProps.startAdornment}
                    </>
                  ),
                }}
              />
            );
          }}
        />
      </FormControl>
    </Stack>
  );
};

export default FilterMenu;
