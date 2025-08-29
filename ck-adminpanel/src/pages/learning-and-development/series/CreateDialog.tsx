import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Form,
  FormControl,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Loader2 } from 'lucide-react';
import { useState, useMemo } from 'react';
import { useForm } from 'react-hook-form';
import { cn } from '@/lib/utils';
import { toast } from '@/hooks/use-toast';
import { Textarea } from '@/components/ui/textarea';
import { SingleSelectDropDown } from '@/components/DropDown/SingleSelectDropDown';

type DeptOption = { label: string; value: string };

type Props = {
  isLoader: boolean;
  isOpen: boolean;
  setIsOpen: React.Dispatch<React.SetStateAction<boolean>>;
  callback: (payload: {
    dept: string;
    title: string;
    description?: string | null;
  }) => any;
  /** Optional: pass department options; defaults to L&D and Marketing */
  deptOptions?: DeptOption[];
};

type FormFields = {
  title: string;
  description?: string;
};

const OfficeUserCreateDialog = ({
  isOpen,
  setIsOpen,
  callback,
  isLoader,
  deptOptions,
}: Props) => {
  const form = useForm<FormFields>({
    defaultValues: { title: '', description: '' },
  });

  const [selectedDept, setSelectedDept] = useState<string>(
    'Learning & Development'
  );

  const ToastHandler = (text: string) =>
    toast({
      description: text,
      className: cn(
        'top-0 right-0 flex fixed md:max-w-[420px] md:top-4 md:right-4 z-[9999]'
      ),
      style: { backgroundColor: '#5CB85C', color: 'white', zIndex: 9999 },
    });

  const options: DeptOption[] = useMemo(
    () =>
      deptOptions && deptOptions.length
        ? deptOptions
        : [
            {
              label: 'Learning & Development',
              value: 'Learning & Development',
            },
            { label: 'Marketing Content', value: 'Marketing Content' },
          ],
    [deptOptions]
  );

  const {
    register,
    handleSubmit,
    formState: { errors },
    reset,
  } = form;

  const onSubmit = async (data: FormFields) => {
    if (!selectedDept) {
      ToastHandler('Please select a department.');
      return;
    }
    const payload = {
      dept: selectedDept, // backend resolves dept name -> department_id
      title: data.title.trim(),
      description: data.description?.trim() || null,
    };
    await callback(payload);
    // Optionally close and reset if parent doesn’t control it
    // setIsOpen(false);
    // reset({ title: '', description: '' });
    // setSelectedDept('');
  };

  const isSubmitDisabled =
    isLoader || !selectedDept || !form.getValues('title')?.trim();

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogContent
        className="sm:max-w-[600px] cs-dialog-box"
        onOpenAutoFocus={(e) => e.preventDefault()}
      >
        <DialogHeader>
          <DialogTitle>Add New Series</DialogTitle>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={handleSubmit(onSubmit)}>
            <div className="custom-form-section space-y-4">
              {/* Series Title */}
              <div className="form-group w-full">
                <FormControl className="m-1 w-full">
                  <div>
                    <FormLabel htmlFor="title" className="text-sm font-medium">
                      Series Name
                    </FormLabel>
                    <Input
                      className="mt-2 text-[11px] outline-none focus:outline-none focus:border-none focus-visible:ring-offset-[1px] focus-visible:ring-0"
                      id="title"
                      placeholder="e.g., Onboarding Playbooks"
                      type="text"
                      {...register('title', {
                        required: 'Please enter a series name',
                        minLength: { value: 2, message: 'Too short' },
                        maxLength: { value: 256, message: 'Too long' },
                      })}
                    />
                    {errors.title && (
                      <FormMessage>*{errors.title.message}</FormMessage>
                    )}
                  </div>
                </FormControl>
              </div>

              {/* Description (optional) */}
              <div className="form-group w-full">
                <FormControl className="m-1 w-full">
                  <div>
                    <FormLabel
                      htmlFor="description"
                      className="text-sm font-medium"
                    >
                      Description (optional)
                    </FormLabel>

                    <Textarea
                      id="description"
                      placeholder="Write a short description for this series…"
                      className="mt-2 text-[12px] min-h-[120px] resize-y outline-none focus:outline-none focus:border-none focus-visible:ring-offset-[1px] focus-visible:ring-0"
                      maxLength={500}
                      {...register('description', {
                        maxLength: {
                          value: 500,
                          message: 'Max 500 characters',
                        },
                      })}
                    />

                    {/* show validation message if any */}
                    {errors?.description && (
                      <FormMessage>*{errors.description.message}</FormMessage>
                    )}
                  </div>
                </FormControl>
              </div>

              <DialogFooter className="mt-3">
                <Button
                  disabled={isSubmitDisabled}
                  type="submit"
                  className="ml-auto w-[148px] h-[35px] bg-venus-bg rounded-[20px] text-[12px] leading-[16px] font-semibold text-quinary-bg"
                >
                  {isLoader && (
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  )}
                  Add
                </Button>
              </DialogFooter>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
};

export default OfficeUserCreateDialog;
