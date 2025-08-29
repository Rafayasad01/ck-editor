// import { useToast } from '@/hooks/use-toast';
// import { cn } from '@/lib/utils';
// import { useState } from 'react';
// import { button } from '@/components/ui/button';
// import { setShopTenantState } from "@/redux/features/appSlice";
// import { login } from "@/redux/features/authSlice";
// import { useAppDispatch } from "@/redux/redux-hooks";
// import authService from "@/services/adminapp/admin";

// import { getItem } from "@/utils/storage";
import { useCallback, useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { useSelector } from 'react-redux';
import service from '@/services/adminapp/profile-activity';
// import * as service from "@/services/app.service";
// import promiseHandler from "@/utils/promise-handler";

import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
// import { useToast } from "@/hooks/use-toast";
import { cn } from '@/lib/utils';
import { Eye, EyeOff, Loader2 } from 'lucide-react';
// import { button } from '@/components/ui/button';
// import assets from "@/assets/images";
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { NavLink } from 'react-router-dom';
import { SingleSelectDropDown } from '@/components/DropDown/SingleSelectDropDown';
import assets from '@/assets/images';
import promiseHandler from '@/utils/promise-handler';
import authService from '@/services/adminapp/admin';
// import { useForm } from 'react-hook-form';
// import { Button } from '@/components/ui/button';
// import { login } from '@/redux/features/authSlice';
// import { useAppDispatch } from '@/redux/redux-hooks';
// import { setShopTenantState } from '@/redux/features/appSlice';
// import { useSelector } from 'react-redux';
// import { getItem } from '@/utils/storage';

interface registerFields {
  fullname: string;
  department: string;
  email: string;
  password: string;
  // profileId: string;
}

const Register = () => {
  // const { toast } = useToast();
  const form = useForm<registerFields>();
  const [page, setPage] = useState(0);
  const [limit, setLimit] = useState(10);
  const [search, setSearch] = useState('');
  // const dispatch = useAppDispatch();
  // const localSysConfig: any = getItem("SYSTEM_CONFIG");
  // const systemConfig = useSelector(
  //   (state: any) => state.authState.systemConfig
  // );

  // const ToastHandler = (text: string) => {
  //   return toast({
  //     description: text,
  //     className: cn(
  //       "top-0 right-0 flex fixed md:max-w-[420px] md:top-4 md:right-4"
  //     ),
  //     style: {
  //       backgroundColor: "red",
  //       color: "white",
  //     },
  //   });
  // };
  // console.log('🚀 ~ Register ~ systemConfig:', systemConfig);

  const [passwordVisible, setPasswordVisible] = useState(false);
  const [isLoader, setIsLoader] = useState(false);
  const [permissions, setPermissions] = useState<any[]>([]);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = form;

  useEffect(() => {
    const fetchList = async () => {
      const promise = service.getProfileActivity(search, page, limit);
      const [error, result, ok] = await promiseHandler(promise);
      if (!ok) {
        console.error(error);
        return;
      }
      console.log('result :>> ', result);
      const options = result.data.data.list.map(({ id, name }: any) => ({
        id,
        name,
      }));
      console.log('options :>> ', options);

      setPermissions(options);
      // setTotal(result.data.total);
      // setList(result.data.list);
    };
    fetchList();
  }, [page, limit, search]);

  const onSubmit = useCallback(async (data: registerFields) => {
    const payload = {
      fullname: data.fullname,
      email: data.email,
      password: data.password,
      // profileId: data.profileId,
      department: data.department,
      userRole: 'USER',
    };

    setIsLoader(true);
    const promise = authService.registerService(payload);
    const [error, result] = await promiseHandler(promise);
    // setIsLoading(false);

    if (error) {
      setIsLoader(false);
      console.error(error);
      return;
    }

    setIsLoader(false);
    console.log('result :>> ', result);

    // result.data is the array
    // setList([...list, ...result.data]);
    // setTotal((prev) => prev + 1);
  }, []);

  const togglePasswordVisibility = () => {
    setPasswordVisible(!passwordVisible);
  };

  return (
    <div className="grid grid-cols-2 items-center h-full w-full">
      <div className="max-w-[670px] h-screen">
        <img
          src={assets.images.signBanner}
          alt="banner"
          className="w-full max-w-full h-full object-contain"
        />
      </div>

      <div className="w-[80%] col-span-1 p-5">
        <div className="w-full h-[20px] flex items-center mt-10 justify-center mb-5">
          {/* <img
            src={assets.images.logo}
            alt="login avatar"
            className="w-[100px] h-[100px] object-contain"
          /> */}
          <p>CK - Logo</p>
        </div>
        <div className="max-w-[242px] mx-auto">
          <h1 className="text-[48px] font-semibold capitalize text-center leading-[normal] text-tertiary-bg">
            sign up
          </h1>
          <p className="text-[10px] leading-normal text-center font-normal text-quaternary-bg">
            By signing up, you agree to our{' '}
            <NavLink to="" className="font-semibold text-tertiary-bg">
              Privacy Policy
            </NavLink>{' '}
            and{' '}
            <NavLink to="" className="font-semibold text-tertiary-bg">
              Terms and Conditions
            </NavLink>
          </p>
        </div>
        <div className="flex items-center justify-center">
          <Form {...form}>
            <form onSubmit={handleSubmit(onSubmit)}>
              <div className="">
                <div className="form-group">
                  <div className="grid grid-cols-2 gap-8">
                    {/* Full Name */}
                    <FormField
                      control={form.control}
                      name="fullname"
                      rules={{ required: 'Please enter your full name.' }}
                      render={({ field }) => (
                        <FormItem className="form-group w-full">
                          <FormLabel className="text-[14px] font-medium ml-1 text-tertiary-bg">
                            Full Name
                          </FormLabel>
                          <FormControl>
                            <Input
                              {...field}
                              id="fullName"
                              placeholder="Enter your full name"
                              className="rounded-[10px] h-[40px] px-2 bg-primary-bg text-secondary-bg mt-2 text-[14px] font-medium outline-none focus-visible:ring-0 focus-visible:ring-offset-0"
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="department"
                      rules={{ required: 'Please enter your department.' }}
                      render={({ field }) => (
                        <FormItem className="form-group w-full">
                          <FormLabel className="text-[14px] font-medium ml-1 text-tertiary-bg">
                            Department
                          </FormLabel>
                          <FormControl>
                            <Input
                              {...field}
                              id="fullName"
                              placeholder="Enter your full name"
                              className="rounded-[10px] h-[40px] px-2 bg-primary-bg text-secondary-bg mt-2 text-[14px] font-medium outline-none focus-visible:ring-0 focus-visible:ring-offset-0"
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-8 mt-2">
                    {/* Email */}
                    <FormField
                      control={form.control}
                      name="email"
                      rules={{
                        required: 'Please enter your email.',
                        pattern: {
                          value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
                          message: 'Please enter a valid email address.',
                        },
                      }}
                      render={({ field }) => (
                        <FormItem className="form-group w-full">
                          <FormLabel className="text-[14px] font-medium ml-1 text-tertiary-bg">
                            Email
                          </FormLabel>
                          <FormControl>
                            <Input
                              {...field}
                              id="email"
                              type="email"
                              placeholder="Enter your email"
                              className="rounded-[10px] h-[40px] px-2 bg-primary-bg text-secondary-bg mt-2 text-[14px] font-medium outline-none focus-visible:ring-0 focus-visible:ring-offset-0"
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    {/* Password */}
                    <FormField
                      control={form.control}
                      name="password"
                      rules={{ required: 'Please enter your password.' }}
                      render={({ field }) => (
                        <FormItem className="form-group w-full">
                          <FormLabel className="text-[14px] font-medium ml-1 text-tertiary-bg">
                            Password
                          </FormLabel>
                          <div className="relative">
                            <FormControl>
                              <Input
                                {...field}
                                id="password"
                                type={passwordVisible ? 'text' : 'password'}
                                placeholder="********"
                                className="h-[40px] px-2 bg-primary-bg text-secondary-bg mt-2 text-[14px] font-medium outline-none focus-visible:ring-0 focus-visible:ring-offset-0 rounded-[10px]"
                              />
                            </FormControl>
                            <Button
                              variant="ghost"
                              type="button"
                              className="bg-transparent absolute inset-y-0 top-[7px] right-[-7px] flex items-center hover:bg-primary-bg"
                              onClick={togglePasswordVisibility}
                              aria-label={
                                passwordVisible
                                  ? 'Hide password'
                                  : 'Show password'
                              }
                            >
                              {passwordVisible ? (
                                <EyeOff color="black" />
                              ) : (
                                <Eye color="black" />
                              )}
                            </Button>
                          </div>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>

                  {/* Permission (single select) */}
                  {/* <div className="w-full">
                    <FormLabel
                      htmlFor="profilePermission"
                      className="text-sm font-medium my-2 mt-2 block"
                    >
                      Permission
                    </FormLabel>
                    <SingleSelectDropDown
                      control={form.control}
                      name="profileId"
                      label=""
                      items={permissions}
                      placeholder="Choose an option"
                      rules={{ required: 'This field is required' }}
                    />
                  </div> */}
                </div>
                <div className="mt-8 w-full ">
                  <Button
                    disabled={!!isLoader}
                    className="w-full p-0 py-2 text-quinary-bg
                    h-[60px] text-[16px] font-semibold hover:bg-secondary-bg rounded-[20px]"
                    color="inherit"
                    title="Register"
                    type="submit"
                  >
                    {isLoader && <Loader2 className="animate-spin" />}
                    {'Register'}
                  </Button>
                </div>
              </div>
            </form>
          </Form>
        </div>
      </div>
    </div>
  );
};

export default Register;
